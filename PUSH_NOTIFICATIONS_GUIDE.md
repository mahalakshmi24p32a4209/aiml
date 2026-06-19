# AIML Connect Browser Push Notifications Implementation

## Overview
Complete implementation of browser push notifications using Web Push Protocol (VAPID keys) for the AIML Connect platform. Users receive notifications even when the application is closed.

## Architecture

### Backend Stack
- **Framework**: FastAPI
- **Push Library**: pywebpush
- **Database**: PostgreSQL
- **Protocol**: Web Push Protocol (RFC 8030)
- **Authentication**: Firebase Auth + VAPID Keys

### Frontend Stack
- **Framework**: Next.js 15 with TypeScript
- **Service Worker**: Browser-based background service
- **Context API**: NotificationProvider for global state
- **UI Components**: Tailwind CSS + Lucide icons

## Database Schema

### push_subscriptions Table
```sql
CREATE TABLE push_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh_key TEXT NOT NULL,
  auth_key TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  INDEX idx_user_id (user_id),
  INDEX idx_is_active (is_active)
);
```

## Backend Implementation

### 1. PushNotificationService (`services/push_notification_service.py`)

**Key Methods:**
- `send_push_notification()` - Send to single subscription
- `notify_user()` - Send to all devices of a user
- `notify_class_members()` - Send to all class members
- `notify_all_users()` - Broadcast to all/filtered users
- `get_vapid_public_key()` - Get key for frontend registration

**Features:**
- Token caching (58-min TTL)
- Automatic retry on 401 (invalid endpoint)
- Subscription expiration handling
- Class-based notification routing

### 2. API Endpoints (`routers/notifications.py`)

| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/api/notifications/vapid-public-key` | GET | No | Get VAPID public key |
| `/api/notifications/subscribe` | POST | Yes | Subscribe to push |
| `/api/notifications/unsubscribe` | POST | Yes | Unsubscribe from push |
| `/api/notifications/subscriptions` | GET | Yes | List user subscriptions |
| `/api/notifications/send-test` | POST | Yes | Send test notification |
| `/api/notifications/cleanup` | POST | Admin | Clean inactive subscriptions |

### 3. Notification Triggers (`services/notification_triggers.py`)

Integration points for sending notifications:

```python
# Triggers available:
NotificationTriggers.on_resource_uploaded()
NotificationTriggers.on_announcement_posted()
NotificationTriggers.on_user_added_to_class()
NotificationTriggers.on_event_created()
NotificationTriggers.on_placement_drive_posted()
```

### 4. VAPID Key Generation

Generate VAPID keys (run once and store in .env):

```bash
python backend/generate_vapid_keys.py
```

Output:
```
VAPID_PUBLIC_KEY=<long-base64-string>
VAPID_PRIVATE_KEY=<long-base64-string>
VAPID_SUBJECT=mailto:notifications@aiml-connect.edu
```

## Frontend Implementation

### 1. Service Worker (`public/sw.js`)

**Events Handled:**
- `install` - Cache essential files
- `activate` - Clean old caches
- `push` - Display notifications
- `notificationclick` - Handle notification clicks
- `notificationclose` - Log dismissals
- `fetch` - Provide offline fallback
- `message` - Handle main thread messages

### 2. NotificationProvider Context (`src/contexts/NotificationContext.tsx`)

**Exports:**
```typescript
interface NotificationContextType {
  isSupported: boolean
  permission: NotificationPermission | null
  isSubscribed: boolean
  loading: boolean
  registration: ServiceWorkerRegistration | null
  requestPermission(): Promise<NotificationPermission>
  subscribe(): Promise<PushSubscription | null>
  unsubscribe(): Promise<boolean>
  showNotification(title: string, options?: NotificationOptions): Promise<void>
  subscriptionCount: number
  error: string | null
}
```

**Usage:**
```typescript
import { useNotifications } from "@/contexts/NotificationContext";

function MyComponent() {
  const { isSubscribed, permission, subscribe } = useNotifications();
  
  const handleEnable = async () => {
    if (permission !== "granted") {
      await requestPermission();
    }
    await subscribe();
  };

  return <button onClick={handleEnable}>Enable Notifications</button>;
}
```

### 3. NotificationBell Component (`src/components/notifications/NotificationBell.tsx`)

Features:
- Status indicator (green/red/yellow)
- Unread badge
- Tooltip with status info
- Responsive design

Integration in Navbar:
```typescript
<NotificationBell className="..." />
```

### 4. Notification Settings Page (`src/app/notifications/settings/page.tsx`)

Features:
- Current status display
- Enable/Disable notifications
- Send test notification
- List registered devices
- Educational information
- Admin subscription cleanup

URL: `/notifications/settings`

## Setup Instructions

### Backend Setup

1. **Install dependencies:**
```bash
cd backend
pip install -r requirements.txt
```

2. **Generate VAPID keys:**
```bash
python generate_vapid_keys.py
```

3. **Add to `.env`:**
```
VAPID_PUBLIC_KEY=<generated_public_key>
VAPID_PRIVATE_KEY=<generated_private_key>
VAPID_SUBJECT=mailto:notifications@aiml-connect.edu
```

4. **Run migrations:**
```bash
alembic upgrade head
```

5. **Start backend:**
```bash
uvicorn main:app --port 8000 --reload
```

### Frontend Setup

1. **Install dependencies** (if not already done):
```bash
npm install
```

2. **Start frontend:**
```bash
npm run dev
```

3. **Verify Service Worker:**
- Open DevTools → Application → Service Workers
- Should see registered `/sw.js`

## User Flow

### First-Time Permission Request

```
User logs in
  ↓
Page loads → NotificationProvider initializes
  ↓
Service Worker registers
  ↓
User visits /notifications/settings (or sees prompt)
  ↓
"Allow AIML Connect to send notifications?" (Browser dialog)
  ↓
If accepted:
  - VAPID public key fetched
  - Push subscription created
  - Subscription sent to backend
  - Stored in database
```

### Receiving Notifications

```
User has accepted notifications
  ↓
Admin/Faculty uploads resource/posts announcement
  ↓
Backend trigger called → NotificationTriggers.on_resource_uploaded()
  ↓
PushNotificationService sends to class members
  ↓
Browser receives push message
  ↓
Service Worker's push event listener
  ↓
Notification displayed (even if app closed)
  ↓
User clicks → notification click handler
  ↓
App opened to /resources or relevant URL
```

## Integration with Existing Features

### Add to Resource Upload Router

```python
from services.notification_triggers import NotificationTriggers

@router.post("/resources")
async def create_resource(
    resource: ResourceCreate,
    user_info: Dict = Depends(verify_firebase_token),
    db: Session = Depends(get_db),
):
    # ... create resource ...
    
    # Send notifications
    NotificationTriggers.on_resource_uploaded(
        db=db,
        resource_id=str(new_resource.id),
        resource_title=resource.title,
        resource_subject=resource.subject,
        resource_unit=resource.unit,
        class_ids=[str(rc.class_id) for rc in resource_classes],  # if applicable
    )
    
    return {"status": "created", "resource": resource}
```

### Add to Announcement Router

```python
@router.post("/announcements")
async def create_announcement(
    announcement: AnnouncementCreate,
    user_info: Dict = Depends(verify_firebase_token),
    db: Session = Depends(get_db),
):
    # ... create announcement ...
    
    # Send notifications
    NotificationTriggers.on_announcement_posted(
        db=db,
        announcement_id=str(new_announcement.id),
        announcement_title=announcement.title,
        announcement_priority=announcement.priority,
        class_ids=[str(ac.class_id) for ac in announcement_classes],
    )
    
    return {"status": "created", "announcement": announcement}
```

## Security Considerations

### 1. Authenticated Subscriptions Only
- All endpoints require Firebase authentication
- User can only manage their own subscriptions
- Subscriptions tied to user_id via foreign key

### 2. VAPID Private Key Protection
- Never commit to version control
- Store in secure `.env` file
- Use environment variables in production
- Rotate periodically if exposed

### 3. Endpoint Security
- Subscriptions use unique endpoints (HTTPS only from browsers)
- Invalid endpoints automatically marked as inactive
- Automatic cleanup of expired subscriptions

### 4. Cross-Origin Protection
- Service Worker scope limited to `/`
- CORS already configured
- Push messages validated with VAPID signature

## Testing Checklist

- [ ] Generate and configure VAPID keys
- [ ] Run database migrations
- [ ] Install `pywebpush` dependency
- [ ] Start backend and verify `/api/notifications/vapid-public-key` responds
- [ ] Start frontend
- [ ] Navigate to `/notifications/settings`
- [ ] Allow notification permission
- [ ] Send test notification - should appear
- [ ] Close app and send test notification - should still appear
- [ ] Test class-based notifications (if implemented)
- [ ] Test unsubscribe flow
- [ ] Check browser DevTools for Service Worker registration
- [ ] Verify `/api/notifications/subscriptions` returns active subscriptions

## Troubleshooting

### Service Worker Not Registering

**Problem:** `sw.js` returns 404
- Ensure `public/sw.js` exists
- Check Next.js build output
- Clear browser cache: DevTools → Application → Clear storage

### Notifications Not Appearing

**Problem:** Permission granted but no notifications
- Check browser notification settings (system-level)
- Verify Service Worker is active in DevTools
- Check browser console for errors
- Ensure VAPID keys are configured

**Problem:** Notifications appear in DevTools but not in OS
- This is normal - DevTools shows simulated notifications
- Use test notification button to verify real notifications
- Check OS notification permissions

### 401 Unauthorized on Endpoints

**Problem:** `/api/notifications/subscribe` returns 401
- Verify Firebase token is being sent
- Check if user is authenticated
- Clear localStorage and re-login
- Check browser console for auth errors

### VAPID Key Errors

**Problem:** "Invalid VAPID credentials"
- Regenerate keys: `python generate_vapid_keys.py`
- Ensure keys are in `.env`
- Restart backend
- Delete old subscriptions from database

## Production Deployment

1. **Environment Variables:**
   - Set `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` securely
   - Use managed secrets (AWS Secrets Manager, Azure Key Vault, etc.)

2. **Database:**
   - Run migrations on production database
   - Create indexes for better query performance

3. **Monitoring:**
   - Log failed push attempts
   - Monitor subscription cleanup
   - Track notification delivery rates

4. **Scaling:**
   - Consider async task queue for high-volume notifications
   - Use Celery + Redis for queued delivery
   - Implement rate limiting to prevent abuse

## File Structure

```
backend/
  ├── services/
  │   ├── __init__.py
  │   ├── push_notification_service.py
  │   └── notification_triggers.py
  ├── routers/
  │   └── notifications.py
  ├── models.py (+ PushSubscription model)
  ├── main.py (+ notifications router registration)
  ├── requirements.txt (+ pywebpush)
  └── generate_vapid_keys.py

frontend/
  ├── public/
  │   └── sw.js
  ├── src/
  │   ├── contexts/
  │   │   └── NotificationContext.tsx
  │   ├── components/
  │   │   └── notifications/
  │   │       └── NotificationBell.tsx
  │   ├── app/
  │   │   ├── layout.tsx (+ NotificationProvider)
  │   │   └── notifications/
  │   │       └── settings/
  │   │           └── page.tsx
  │   └── components/
  │       └── layout/
  │           └── Navbar.tsx (+ NotificationBell)
```

## Future Enhancements

1. **Notification Preferences**
   - User can disable specific types (resources, announcements, etc.)
   - Time-based quiet hours
   - Per-class notification settings

2. **Notification History**
   - Database table for delivered notifications
   - History UI to view past notifications
   - Mark as read/unread

3. **Advanced Targeting**
   - User segments (by year, class, role)
   - Geographic or device-specific targeting
   - A/B testing for notification content

4. **Email Integration**
   - Fallback email notifications
   - Digest emails for important updates
   - Email notification preferences

5. **Analytics**
   - Track notification delivery rates
   - User engagement metrics
   - Click-through rates

## References

- [Web Push API MDN](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)
- [Web Push Protocol RFC 8030](https://tools.ietf.org/html/rfc8030)
- [VAPID Standard RFC 8292](https://tools.ietf.org/html/rfc8292)
- [Service Workers MDN](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [pywebpush Documentation](https://github.com/web-push-libs/pywebpush)
