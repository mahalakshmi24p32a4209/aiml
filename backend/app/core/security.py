from fastapi import HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import jwt, JWTError
import httpx
import os
from dotenv import load_dotenv
from typing import Optional, Dict, Any
import firebase_admin
from firebase_admin import credentials, auth as firebase_auth

load_dotenv()

security = HTTPBearer()

FIREBASE_PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID", "aiml-department")
GOOGLE_PUBLIC_KEYS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken-system@system.gserviceaccount.com"

# Cache for Google public keys to avoid fetching on every request
_public_keys_cache: Dict[str, str] = {}

# Initialize Firebase Admin SDK if service account file is available
firebase_creds_path = os.getenv("FIREBASE_CREDENTIALS")
firebase_initialized = False

if firebase_creds_path:
    # Try direct and relative paths
    path_candidates = [
        firebase_creds_path,
        os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), firebase_creds_path)
    ]
    for candidate in path_candidates:
        if os.path.exists(candidate):
            try:
                # Avoid re-initialization if already initialized in another module
                if not firebase_admin._apps:
                    cred = credentials.Certificate(candidate)
                    firebase_admin.initialize_app(cred)
                firebase_initialized = True
                print(f"Firebase Admin SDK initialized successfully in core security using: {candidate}")
                break
            except Exception as e:
                print(f"Error initializing Firebase Admin SDK with candidate {candidate}: {e}")
                # Mark initialized if another module did it
                if firebase_admin._apps:
                    firebase_initialized = True
                    break

if not firebase_initialized and firebase_admin._apps:
    firebase_initialized = True

if not firebase_initialized:
    print("Warning: Firebase Admin SDK not initialized in core security. Verification will fallback to manual JWT decoding.")


async def get_public_keys() -> Dict[str, str]:
    """Fetch and cache Google's public certificates."""
    global _public_keys_cache
    if not _public_keys_cache:
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(GOOGLE_PUBLIC_KEYS_URL)
                if response.status_code == 200:
                    _public_keys_cache = response.json()
        except Exception as e:
            print(f"Error fetching Google public keys: {e}")
    return _public_keys_cache


async def verify_firebase_token(
    credentials: HTTPAuthorizationCredentials = Security(security)
) -> Dict[str, Any]:
    """Decode and verify the Firebase ID token from the Bearer header."""
    token = credentials.credentials
    
    # Development Bypass Option
    # Format: dev-token-{role}-{email}
    if token.startswith("dev-token-"):
        parts = token.split("-")
        role = parts[2] if len(parts) > 2 else "student"
        email = parts[3] if len(parts) > 3 else "dev@aiml.edu"
        uid = f"dev-uid-{role}"
        return {
            "uid": uid,
            "email": email,
            "role": role
        }

    # Verify using Firebase Admin SDK if initialized
    if firebase_initialized:
        try:
            decoded_token = firebase_auth.verify_id_token(token)
            uid = decoded_token.get("uid")
            email = decoded_token.get("email")
            role = decoded_token.get("role", "student")
            return {
                "uid": uid,
                "email": email,
                "role": role
            }
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Firebase ID token verification failed: {str(e)}"
            )

    try:
        # Get certificate ID from token header
        unverified_header = jwt.get_unverified_header(token)
        kid = unverified_header.get("kid")
        if not kid:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token header: missing 'kid'"
            )

        public_keys = await get_public_keys()
        public_key = public_keys.get(kid)
        if not public_key:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid signature key identifier"
            )

        # Verify JWT
        payload = jwt.decode(
            token,
            public_key,
            algorithms=["RS256"],
            audience=FIREBASE_PROJECT_ID,
            issuer=f"https://securetoken.google.com/{FIREBASE_PROJECT_ID}"
        )
        
        # Extract fields
        uid = payload.get("sub")
        email = payload.get("email")
        role = payload.get("role", "student")

        return {
            "uid": uid,
            "email": email,
            "role": role
        }

    except JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Token verification failed: {str(e)}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Authentication failed: {str(e)}"
        )
