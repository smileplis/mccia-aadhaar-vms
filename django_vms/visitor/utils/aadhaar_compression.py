"""
Aadhaar QR Code Compression Utility
Implements UIDAI's specific compression pipeline for QR code generation.

Pipeline: JWT → ISO-8859-1 → 0xFF → Gzip → BigInt → Base-10 string
"""

import gzip
import jwt
import uuid
import logging
from datetime import datetime, timedelta
from pathlib import Path
from django.conf import settings

logger = logging.getLogger(__name__)


# Cache for private key to avoid repeated disk I/O
_PRIVATE_KEY_CACHE = None


def get_private_key():
    """
    Load and cache the private key from disk.
    Returns None if key file does not exist.
    """
    global _PRIVATE_KEY_CACHE
    if _PRIVATE_KEY_CACHE is not None:
        return _PRIVATE_KEY_CACHE

    try:
        private_key_path = settings.PRIVATE_KEY_PATH
        if private_key_path.exists():
            with open(private_key_path, 'r') as f:
                _PRIVATE_KEY_CACHE = f.read()
    except Exception as e:
        logger.error(f"Failed to load private key: {e}")

    return _PRIVATE_KEY_CACHE


def generate_qr_session(visitor_context=None):
    """
    Generate a QR code session for Aadhaar verification.
    
    Args:
        visitor_context: Optional dict with pre-check-in data (branch, host, etc.)
    
    Returns:
        dict with txn_id, qr_data, and expires_at
    """
    txn_id = str(uuid.uuid4())
    
    # Create JWT payload as per UIDAI specifications
    payload = {
        'txnId': txn_id,
        'aua': settings.AUA_CODE,
        'sa': settings.SA_CODE,
        'callback': settings.CALLBACK_URL,
        'scope': ['name', 'photo', 'mobile'],  # Data scopes requested
        'iat': int(datetime.now().timestamp()),
        'exp': int((datetime.now() + timedelta(seconds=settings.JWT_EXPIRY_SECONDS)).timestamp()),
        'iss': settings.JWT_ISSUER,
    }
    
    # Add visitor context if provided
    if visitor_context:
        payload['context'] = visitor_context
    
    try:
        # Load private key for JWT signing
        private_key = get_private_key()
        
        if private_key:
            # Sign JWT with RS256
            token = jwt.encode(payload, private_key, algorithm='RS256')
            logger.info(f"JWT signed with RS256 for txn: {txn_id}")
        else:
            # Development mode - use HS256 with secret
            token = jwt.encode(payload, settings.SECRET_KEY, algorithm='HS256')
            logger.warning(f"Using HS256 (dev mode) for txn: {txn_id}")
        
        # Apply UIDAI compression pipeline
        compressed_data = compress_for_qr(token)
        
        return {
            'txn_id': txn_id,
            'qr_data': compressed_data,
            'expires_at': datetime.now() + timedelta(seconds=settings.JWT_EXPIRY_SECONDS),
            'jwt': token,  # Keep original for debugging
        }
        
    except Exception as e:
        logger.error(f"QR generation failed: {e}")
        raise


def compress_for_qr(jwt_token):
    """
    Apply UIDAI's compression pipeline to JWT token.
    
    Pipeline:
    1. Convert JWT string to ISO-8859-1 bytes
    2. Append 0xFF delimiter
    3. Gzip compress
    4. Convert to BigInt
    5. Return Base-10 string
    
    Args:
        jwt_token: The signed JWT string
    
    Returns:
        Base-10 string representation for QR code
    """
    try:
        # Step 1: Convert to ISO-8859-1 bytes
        jwt_bytes = jwt_token.encode('iso-8859-1')
        
        # Step 2: Append 0xFF delimiter
        with_delimiter = jwt_bytes + bytes([0xFF])
        
        # Step 3: Gzip compress
        compressed = gzip.compress(with_delimiter, compresslevel=9)
        
        # Step 4: Convert to BigInt
        big_int = int.from_bytes(compressed, byteorder='big')
        
        # Step 5: Return Base-10 string
        return str(big_int)
        
    except Exception as e:
        logger.error(f"Compression failed: {e}")
        raise


def decompress_qr(compressed_data):
    """
    Reverse the compression to extract JWT.
    Used for testing/debugging.
    
    Args:
        compressed_data: Base-10 string from QR code
    
    Returns:
        Original JWT string
    """
    try:
        # Convert Base-10 string back to BigInt
        big_int = int(compressed_data)
        
        # Calculate byte length
        byte_length = (big_int.bit_length() + 7) // 8
        
        # Convert to bytes
        compressed = big_int.to_bytes(byte_length, byteorder='big')
        
        # Gzip decompress
        decompressed = gzip.decompress(compressed)
        
        # Remove 0xFF delimiter and decode
        if decompressed.endswith(bytes([0xFF])):
            decompressed = decompressed[:-1]
        
        return decompressed.decode('iso-8859-1')
        
    except Exception as e:
        logger.error(f"Decompression failed: {e}")
        raise
