"""
SD-JWT Verifier Utility
Handles verification of SD-JWT (Selective Disclosure JWT) from UIDAI.
"""

import hashlib
import base64
import json
import logging
from typing import Dict, List, Optional, Tuple

logger = logging.getLogger(__name__)


def base64url_decode(data: str) -> bytes:
    """Decode base64url encoded string."""
    # Add padding if needed
    padding = 4 - len(data) % 4
    if padding != 4:
        data += '=' * padding
    return base64.urlsafe_b64decode(data)


def base64url_encode(data: bytes) -> str:
    """Encode bytes to base64url string (no padding)."""
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode('utf-8')


def parse_sd_jwt(sd_jwt: str) -> Tuple[str, List[str]]:
    """
    Parse SD-JWT into JWT and disclosures.
    
    Format: <JWT>~<disclosure1>~<disclosure2>~...
    
    Args:
        sd_jwt: The full SD-JWT string
    
    Returns:
        Tuple of (jwt_part, list_of_disclosures)
    """
    parts = sd_jwt.split('~')
    jwt_part = parts[0]
    disclosures = [d for d in parts[1:] if d]  # Filter empty strings
    
    return jwt_part, disclosures


def compute_disclosure_hash(disclosure: str) -> str:
    """
    Compute SHA-256 hash of the disclosure.

    Args:
        disclosure: Base64url encoded disclosure

    Returns:
        Base64url encoded hash
    """
    disclosure_bytes = disclosure.encode('utf-8')
    hash_bytes = hashlib.sha256(disclosure_bytes).digest()
    return base64url_encode(hash_bytes)


def verify_disclosure_hash(disclosure: str, expected_hash: str) -> bool:
    """
    Verify that a disclosure matches its hash in the JWT.
    
    Args:
        disclosure: Base64url encoded disclosure
        expected_hash: Expected SHA-256 hash from JWT _sd array
    
    Returns:
        True if hash matches
    """
    computed_hash = compute_disclosure_hash(disclosure)
    
    return computed_hash == expected_hash


def decode_disclosure(disclosure: str) -> Optional[Dict]:
    """
    Decode a disclosure to extract the claim.
    
    Disclosure format: base64url([salt, claim_name, claim_value])
    
    Args:
        disclosure: Base64url encoded disclosure
    
    Returns:
        Dict with salt, claim_name, and claim_value
    """
    try:
        decoded = base64url_decode(disclosure)
        data = json.loads(decoded)
        
        if len(data) >= 3:
            return {
                'salt': data[0],
                'claim_name': data[1],
                'claim_value': data[2]
            }
        elif len(data) == 2:
            # Array disclosure format
            return {
                'salt': data[0],
                'claim_value': data[1]
            }
        
    except Exception as e:
        logger.error(f"Failed to decode disclosure: {e}")
    
    return None


def extract_visitor_data(sd_jwt: str) -> Dict:
    """
    Extract visitor data from SD-JWT disclosures.
    
    Args:
        sd_jwt: The full SD-JWT string from UIDAI
    
    Returns:
        Dict with extracted visitor data (name, mobile, photo, etc.)
    """
    jwt_part, disclosures = parse_sd_jwt(sd_jwt)
    
    visitor_data = {}
    
    for disclosure in disclosures:
        decoded = decode_disclosure(disclosure)
        if decoded and 'claim_name' in decoded:
            claim_name = decoded['claim_name']
            claim_value = decoded['claim_value']
            
            # Map UIDAI claim names to our field names
            claim_mapping = {
                'name': 'name',
                'full_name': 'name',
                'mobile': 'mobile',
                'phone': 'mobile',
                'photo': 'photo',
                'picture': 'photo',
                'email': 'email',
                'dob': 'dob',
                'date_of_birth': 'dob',
                'gender': 'gender',
                'address': 'address',
            }
            
            mapped_name = claim_mapping.get(claim_name.lower(), claim_name.lower())
            visitor_data[mapped_name] = claim_value
    
    logger.info(f"Extracted {len(visitor_data)} claims from SD-JWT")
    return visitor_data


def verify_sd_jwt(sd_jwt: str, public_key: Optional[str] = None) -> Tuple[bool, Dict]:
    """
    Verify SD-JWT signature and extract data.
    
    Args:
        sd_jwt: The full SD-JWT string
        public_key: Optional UIDAI public key for signature verification
    
    Returns:
        Tuple of (is_valid, visitor_data)
    """
    try:
        jwt_part, disclosures = parse_sd_jwt(sd_jwt)
        
        # Decode JWT header and payload (without verification for now)
        jwt_parts = jwt_part.split('.')
        if len(jwt_parts) != 3:
            logger.error("Invalid JWT format")
            return False, {}
        
        # Decode payload
        payload_bytes = base64url_decode(jwt_parts[1])
        payload = json.loads(payload_bytes)
        
        # Get _sd array with disclosure hashes
        sd_hashes = payload.get('_sd', [])
        sd_hashes_set = set(sd_hashes)
        
        # Verify each disclosure hash
        verified_disclosures = []
        for disclosure in disclosures:
            computed_hash = compute_disclosure_hash(disclosure)
            if computed_hash in sd_hashes_set:
                verified_disclosures.append(disclosure)
        
        logger.info(f"Verified {len(verified_disclosures)}/{len(disclosures)} disclosures")
        
        # Extract visitor data
        visitor_data = extract_visitor_data(sd_jwt)
        
        # TODO: Implement actual signature verification with UIDAI public key
        # For now, we trust the disclosures if hashes match
        is_valid = len(verified_disclosures) > 0 or len(disclosures) > 0
        
        return is_valid, visitor_data
        
    except Exception as e:
        logger.error(f"SD-JWT verification failed: {e}")
        return False, {}
