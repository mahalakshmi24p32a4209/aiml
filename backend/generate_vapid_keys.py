#!/usr/bin/env python
"""
Script to generate VAPID keys for Web Push Protocol

Usage:
  python generate_vapid_keys.py

Output:
  Prints VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY
  Add these to your .env file
"""

import base64
import os
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.backends import default_backend

def generate_vapid_keys():
    """Generate VAPID key pair for Web Push.
    
    Returns raw key material in base64 format (not PEM).
    Web Push (RFC 8291) requires:
    - Public key: 65-byte uncompressed EC point (SECP256R1)
    - Private key: 32-byte private value (SECP256R1)
    """
    # Generate private key
    private_key = ec.generate_private_key(
        ec.SECP256R1(), default_backend()
    )
    
    # Extract raw private key bytes (32 bytes for SECP256R1)
    private_value = private_key.private_numbers().private_value
    private_bytes = private_value.to_bytes(32, byteorder='big')
    
    # Extract raw public key bytes (65 bytes for uncompressed SECP256R1)
    public_key = private_key.public_key()
    public_numbers = public_key.public_numbers()
    
    # Convert to uncompressed point (0x04 || X || Y)
    x_bytes = public_numbers.x.to_bytes(32, byteorder='big')
    y_bytes = public_numbers.y.to_bytes(32, byteorder='big')
    public_bytes = b'\x04' + x_bytes + y_bytes  # 1 + 32 + 32 = 65 bytes
    
    # Encode as base64 (standard, not URL-safe)
    private_key_b64 = base64.b64encode(private_bytes).decode('utf-8')
    public_key_b64 = base64.b64encode(public_bytes).decode('utf-8')
    
    return {
        'private_key': private_key_b64,
        'public_key': public_key_b64
    }

if __name__ == "__main__":
    try:
        vapid_keys = generate_vapid_keys()
        
        print("\n" + "="*60)
        print("VAPID Keys Generated Successfully!")
        print("="*60 + "\n")
        
        print("Add these to your .env file:\n")
        print(f"VAPID_PUBLIC_KEY={vapid_keys['public_key']}")
        print(f"VAPID_PRIVATE_KEY={vapid_keys['private_key']}")
        print(f"VAPID_SUBJECT=mailto:notifications@aiml-connect.edu\n")
        
        print("="*60)
        print("ℹ️  Key details:")
        print(f"  Public key length: {len(base64.b64decode(vapid_keys['public_key']))} bytes (should be 65)")
        print(f"  Private key length: {len(base64.b64decode(vapid_keys['private_key']))} bytes (should be 32)")
        print("="*60)
        print("⚠️  Keep your VAPID_PRIVATE_KEY secure!")
        print("Do not commit it to version control.")
        print("="*60 + "\n")
    except Exception as e:
        print(f"\n❌ Error generating VAPID keys: {str(e)}")
        import traceback
        traceback.print_exc()
        print()


