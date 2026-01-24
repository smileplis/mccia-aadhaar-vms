from django.test import TestCase
import json
import base64
import hashlib
import secrets
from .utils.sd_jwt_verifier import verify_sd_jwt, base64url_encode, extract_visitor_data

class SdJwtVerifierTests(TestCase):
    def setUp(self):
        self.sd_jwt, self.expected_data = self.create_dummy_sd_jwt()

    def create_dummy_sd_jwt(self, num_disclosures=5):
        disclosures = []
        hashes = []
        expected_data = {}

        # Claims mapping based on extract_visitor_data
        claims = [
            ('name', 'John Doe'),
            ('mobile', '1234567890'),
            ('email', 'john@example.com'),
            ('dob', '01-01-1990'),
            ('gender', 'M')
        ]

        for i, (claim_name, claim_value) in enumerate(claims):
            salt = secrets.token_hex(8)

            data = [salt, claim_name, claim_value]
            json_data = json.dumps(data)
            encoded_disclosure = base64url_encode(json_data.encode('utf-8'))
            disclosures.append(encoded_disclosure)

            # Calculate hash
            hash_bytes = hashlib.sha256(encoded_disclosure.encode('utf-8')).digest()
            hashes.append(base64url_encode(hash_bytes))

            expected_data[claim_name] = claim_value

        # Create JWT
        header = {"alg": "none", "typ": "JWT"}
        payload = {
            "iss": "test_issuer",
            "_sd": hashes
        }

        encoded_header = base64url_encode(json.dumps(header).encode('utf-8'))
        encoded_payload = base64url_encode(json.dumps(payload).encode('utf-8'))
        jwt = f"{encoded_header}.{encoded_payload}."

        sd_jwt = f"{jwt}~{'~'.join(disclosures)}"
        return sd_jwt, expected_data

    def test_verify_sd_jwt(self):
        """Test that verify_sd_jwt correctly extracts data."""
        is_valid, visitor_data = verify_sd_jwt(self.sd_jwt)

        self.assertTrue(is_valid)
        self.assertEqual(visitor_data, self.expected_data)

    def test_extract_visitor_data(self):
        """Test extract_visitor_data directly."""
        visitor_data = extract_visitor_data(self.sd_jwt)
        self.assertEqual(visitor_data, self.expected_data)
