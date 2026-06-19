# AIML Connect Push Notifications - Quick Start Guide

## 5-Minute Setup

### Backend (5 minutes)

1. **Install pywebpush:**
```bash
cd backend
pip install pywebpush==1.14.1
```

2. **Generate VAPID keys:**
```bash
python generate_vapid_keys.py
```

3. **Add to `.env` file:**
```
VAPID_PUBLIC_KEY=<copy from output>
VAPID_PRIVATE_KEY=<copy from output>
VAPID_SUBJECT=mailto:notifications@aiml-connect.edu
```

4. **Run database migrations:**
```bash
alembic revision --autogenerate -m "add_push_subscriptions"
alembic upgrade head
```

5. **Restart backend:**
```bash
uvicorn main:app --port 8000 --reload
```

### Frontend (Already included!)

The frontend is already fully implemented. Just:

1. **Start frontend:**
```bash
npm run dev
```

2. **Verify setup:**
   - Open http://localhost:3000
   - Open DevTools → Application → Service Workers
   - Should see `/sw.js` registered
   - Go to `/notifications/settings`
   - Click "Enable Notifications"
   - Click "Send Test Notification"
   - Notification should appear!

## What's Implemented

### ✅ Backend
- [x] PushNotificationService (send to users, classes, broadcast)
- [x] API endpoints (subscribe, unsubscribe, test, cleanup)
- [x] Database model (push_subscriptions)
- [x] VAPID key generation
- [x] Notification triggers (resources, announcements, classes, events)

### ✅ Frontend
- [x] Service Worker (sw.js) with push event handling
- [x] NotificationProvider context
- [x] NotificationBell component
- [x] Notification settings page
- [x] Navbar integration

## How to Use

### 1. Enable Notifications (User)

```
Go to /notifications/settings
↓
Click "Enable Notifications"
↓
Browser permission dialog appears
↓
Click "Allow"
↓
Subscription sent to backend
↓
✅ Ready to receive notifications!
```

### 2. Send Notification (Backend)

```python
from services.notification_triggers import NotificationTriggers

# When resource uploaded
NotificationTriggers.on_resource_uploaded(
    db=db,
    resource_id="123",
    resource_title="ML Unit 4 Notes",
    resource_subject="Machine Learning",
    resource_unit="Unit 4",
    class_ids=["class-1", "class-2"]  # Optional
)

# When announcement posted
NotificationTriggers.on_announcement_posted(
    db=db,
    announcement_id="456",
    announcement_title="Important Notice",
    announcement_priority="high",
    class_ids=["class-1"]
)

# Add to other routers (resources.py, announcements.py, classes.py, etc.)
```

### 3. Send Notification (API)

```bash
# Test notification
curl -X POST http://localhost:8000/api/notifications/send-test \
  -H "Authorization: Bearer <firebase-token>"

# Response
{
  "status": "sent",
  "message": "Test notification sent to 1 device(s)"
}
```

## Key Files

| File | Purpose |
|------|---------|
| `backend/services/push_notification_service.py` | Send notifications |
| `backend/services/notification_triggers.py` | Event-based triggers |
| `backend/routers/notifications.py` | API endpoints |
| `public/sw.js` | Service Worker |
| `src/contexts/NotificationContext.tsx` | Global notification state |
| `src/components/notifications/NotificationBell.tsx` | Bell UI icon |
| `src/app/notifications/settings/page.tsx` | Settings page |

## Testing

### Test 1: Enable Notifications
- Navigate to `/notifications/settings`
- Click "Enable Notifications"
- Accept permission
- Verify status shows "Subscription Status: Active"

### Test 2: Send Test Notification
- Go to `/notifications/settings`
- Click "Send Test Notification"
- Notification should appear in corner

### Test 3: Close App and Test
- Go to `/notifications/settings`
- Click "Send Test Notification"
- Close browser completely
- Notification still appears in background (if app closed)

### Test 4: Click Notification
- Send test notification
- Click on it
- Should navigate to `/dashboard`

## Troubleshooting

### Q: Service Worker not appearing in DevTools
**A:** Clear cache → Ctrl+Shift+Delete → Hard refresh → Ctrl+F5

### Q: VAPID error when sending notification
**A:** 
- Check VAPID keys are in `.env`
- Restart backend
- Regenerate keys: `python generate_vapid_keys.py`

### Q: Notification permission not working
**A:**
- Allow at OS level (Windows/Mac notification settings)
- Check browser notification settings
- Try incognito mode

### Q: 401 Unauthorized on `/api/notifications/subscribe`
**A:**
- Check Firebase authentication
- Token might be expired
- Try logging out and back in

## Database Setup

If you get "table doesn't exist" error:

```bash
# Create migration
cd backend
alembic revision --autogenerate -m "add_push_subscriptions_table"

# Apply migration
alembic upgrade head

# Verify
psql aiml_db -c "SELECT * FROM push_subscriptions;"
```

## Next Steps

1. **Integrate with Resources Router:**
   - Add `NotificationTriggers.on_resource_uploaded()` in `routers/resources.py`
   
2. **Integrate with Announcements Router:**
   - Add `NotificationTriggers.on_announcement_posted()` in `routers/announcements.py`

3. **Integrate with Classes Router:**
   - Add `NotificationTriggers.on_user_added_to_class()` when user joins

4. **Add Notification History:**
   - Create `notifications` table in database
   - Track delivered notifications

5. **Add User Preferences:**
   - Add `notification_preferences` table
   - Let users disable specific types

## Production Deployment

Before deploying:

1. ✅ Generate fresh VAPID keys
2. ✅ Store keys in secure environment variables
3. ✅ Run database migrations
4. ✅ Test notifications work
5. ✅ Monitor push delivery in logs
6. ✅ Set up alerts for failed subscriptions

## Performance Tips

- Subscriptions cached in memory (no DB query per send)
- Batch notifications for multiple users
- Clean up inactive subscriptions weekly
- Monitor push service latency

## Questions?

Check `PUSH_NOTIFICATIONS_GUIDE.md` for detailed documentation!
