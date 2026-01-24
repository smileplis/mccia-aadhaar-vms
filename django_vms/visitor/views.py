"""
API Views for MCCIA Visitor Management System
Provides REST endpoints for check-in flow, OCR, and verification callbacks.
"""

import json
import logging
import base64
import qrcode
import io
import requests
from datetime import datetime

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.utils import timezone

from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

from .models import VisitorSession, VisitorLog
from .utils import generate_qr_session, verify_sd_jwt, extract_visitor_data

logger = logging.getLogger(__name__)


def load_config():
    """Load configuration from config.json"""
    import os
    config_path = os.path.join(settings.BASE_DIR, 'data', 'config.json')
    try:
        with open(config_path, 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        logger.warning("config.json not found, using defaults")
        return {
            "branches": [],
            "employees": [],
            "purposes": ["Meeting", "Interview", "Delivery", "Personal", "Other"]
        }


@api_view(['GET'])
def health_check(request):
    """Health check endpoint"""
    return Response({
        'status': 'healthy',
        'service': 'MCCIA Aadhaar VMS (Django)',
        'timestamp': datetime.now().isoformat()
    })


@api_view(['GET'])
def get_config(request):
    """Get configuration data (branches, employees, purposes)"""
    config = load_config()
    return Response(config)


@api_view(['GET'])
def get_employees_by_branch(request, branch_id):
    """Get employees filtered by branch"""
    config = load_config()
    employees = [
        emp for emp in config.get('employees', [])
        if emp.get('branchId') == branch_id
    ]
    return Response(employees)


@api_view(['POST'])
def start_checkin(request):
    """
    Start a new check-in session.
    Receives pre-check-in context and returns QR data for Aadhaar verification.
    """
    try:
        data = request.data
        
        # Extract visitor context
        visitor_context = {
            'branchId': data.get('branchId', ''),
            'branchName': data.get('branchName', ''),
            'hostName': data.get('hostName', ''),
            'hostEmail': data.get('hostEmail', ''),
            'company': data.get('company', ''),
            'purpose': data.get('purpose', ''),
        }
        
        # Generate QR session
        qr_session = generate_qr_session(visitor_context)
        
        # Create database session
        session = VisitorSession.objects.create(
            txn_id=qr_session['txn_id'],
            branch_id=visitor_context['branchId'],
            branch_name=visitor_context['branchName'],
            host_name=visitor_context['hostName'],
            host_email=visitor_context['hostEmail'],
            company=visitor_context['company'],
            purpose=visitor_context['purpose'],
            qr_data=qr_session['qr_data'],
        )
        
        # Generate QR code image as base64
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_L,
            box_size=10,
            border=4,
        )
        qr.add_data(qr_session['qr_data'])
        qr.make(fit=True)
        
        img = qr.make_image(fill_color="black", back_color="white")
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        qr_image_base64 = base64.b64encode(buffer.getvalue()).decode()
        
        # Log the action
        VisitorLog.objects.create(
            session=session,
            action='session_created',
            details={'context': visitor_context}
        )
        
        logger.info(f"Check-in session created: {session.txn_id}")
        
        return Response({
            'success': True,
            'txnId': str(session.txn_id),
            'qrData': qr_session['qr_data'],
            'qrImage': f"data:image/png;base64,{qr_image_base64}",
            'expiresAt': qr_session['expires_at'].isoformat(),
        })
        
    except Exception as e:
        logger.error(f"Start check-in failed: {e}")
        return Response(
            {'success': False, 'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
def generate_qr(request):
    """Generate a new QR code for Aadhaar verification"""
    try:
        qr_session = generate_qr_session()
        
        # Generate QR code image
        qr = qrcode.QRCode(version=1, error_correction=qrcode.constants.ERROR_CORRECT_L)
        qr.add_data(qr_session['qr_data'])
        qr.make(fit=True)
        
        img = qr.make_image(fill_color="black", back_color="white")
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        qr_image_base64 = base64.b64encode(buffer.getvalue()).decode()
        
        return Response({
            'success': True,
            'txnId': qr_session['txn_id'],
            'qrData': qr_session['qr_data'],
            'qrImage': f"data:image/png;base64,{qr_image_base64}",
            'expiresAt': qr_session['expires_at'].isoformat(),
        })
        
    except Exception as e:
        logger.error(f"QR generation failed: {e}")
        return Response(
            {'success': False, 'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
def get_session(request, txn_id):
    """Get session status by transaction ID"""
    try:
        session = VisitorSession.objects.get(txn_id=txn_id)
        return Response({
            'success': True,
            'status': session.status,
            'verificationType': session.verification_type,
            'visitorName': session.visitor_name,
            'visitorMobile': session.visitor_mobile,
            'visitorPhoto': session.visitor_photo,
            'createdAt': session.created_at.isoformat(),
            'verifiedAt': session.verified_at.isoformat() if session.verified_at else None,
        })
    except VisitorSession.DoesNotExist:
        return Response(
            {'success': False, 'error': 'Session not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@csrf_exempt
@api_view(['POST'])
def aadhaar_callback(request):
    """
    Callback endpoint for UIDAI to send verified Aadhaar data.
    This is called by UIDAI after user shares their credentials.
    """
    try:
        data = request.data
        txn_id = data.get('txnId')
        sd_jwt = data.get('sdJwt') or data.get('credential')
        
        if not txn_id:
            return Response(
                {'success': False, 'error': 'Missing txnId'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            session = VisitorSession.objects.get(txn_id=txn_id)
        except VisitorSession.DoesNotExist:
            return Response(
                {'success': False, 'error': 'Session not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Verify and extract data from SD-JWT
        if sd_jwt:
            # Load UIDAI public key
            public_key = None
            try:
                if hasattr(settings, 'UIDAI_PUBLIC_KEY_PATH'):
                    with open(settings.UIDAI_PUBLIC_KEY_PATH, 'r') as f:
                        public_key = f.read()
            except Exception as e:
                logger.error(f"Could not load UIDAI public key: {e}")

            is_valid, visitor_data = verify_sd_jwt(sd_jwt, public_key)
            
            if is_valid:
                session.status = 'verified'
                session.verification_type = 'aadhaar'
                session.visitor_name = visitor_data.get('name', '')
                session.visitor_mobile = visitor_data.get('mobile', '')
                session.visitor_email = visitor_data.get('email', '')
                session.visitor_photo = visitor_data.get('photo', '')
                session.verified_at = timezone.now()
                session.save()
                
                # Send WebSocket notification
                notify_session_update(str(session.txn_id), {
                    'status': 'verified',
                    'visitorName': session.visitor_name,
                    'visitorMobile': session.visitor_mobile,
                    'visitorPhoto': session.visitor_photo,
                    'verificationType': 'aadhaar',
                })
                
                # Sync to Google Sheets
                sync_to_google_sheets(session)
                
                logger.info(f"Aadhaar verification successful: {txn_id}")
                
                return Response({'success': True, 'status': 'verified'})
            else:
                session.status = 'failed'
                session.save()
                return Response(
                    {'success': False, 'error': 'SD-JWT verification failed'},
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        return Response(
            {'success': False, 'error': 'Missing credential data'},
            status=status.HTTP_400_BAD_REQUEST
        )
        
    except Exception as e:
        logger.error(f"Callback processing failed: {e}")
        return Response(
            {'success': False, 'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
def mock_callback(request):
    """
    Mock callback for testing without UIDAI integration.
    Simulates successful Aadhaar verification.
    """
    try:
        data = request.data
        txn_id = data.get('txnId')
        
        if not txn_id:
            return Response(
                {'success': False, 'error': 'Missing txnId'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            session = VisitorSession.objects.get(txn_id=txn_id)
        except VisitorSession.DoesNotExist:
            return Response(
                {'success': False, 'error': 'Session not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Mock visitor data
        mock_data = data.get('mockData', {
            'name': 'Test Visitor',
            'mobile': '9876543210',
            'photo': '',
        })
        
        session.status = 'verified'
        session.verification_type = 'aadhaar'
        session.visitor_name = mock_data.get('name', 'Test Visitor')
        session.visitor_mobile = mock_data.get('mobile', '9876543210')
        session.visitor_photo = mock_data.get('photo', '')
        session.verified_at = timezone.now()
        session.save()
        
        # Send WebSocket notification
        notify_session_update(str(session.txn_id), {
            'status': 'verified',
            'visitorName': session.visitor_name,
            'visitorMobile': session.visitor_mobile,
            'visitorPhoto': session.visitor_photo,
            'verificationType': 'aadhaar',
        })
        
        # Sync to Google Sheets
        sync_to_google_sheets(session)
        
        logger.info(f"Mock verification successful: {txn_id}")
        
        return Response({'success': True, 'status': 'verified'})
        
    except Exception as e:
        logger.error(f"Mock callback failed: {e}")
        return Response(
            {'success': False, 'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
def manual_checkin(request):
    """
    Handle manual check-in (fallback when Aadhaar not available).
    """
    try:
        data = request.data
        
        # Create session for manual check-in
        session = VisitorSession.objects.create(
            status='verified',
            verification_type='manual',
            branch_id=data.get('branchId', ''),
            branch_name=data.get('branchName', ''),
            host_name=data.get('hostName', ''),
            host_email=data.get('hostEmail', ''),
            company=data.get('company', ''),
            purpose=data.get('purpose', ''),
            visitor_name=data.get('name', ''),
            visitor_mobile=data.get('mobile', ''),
            visitor_email=data.get('email', ''),
            visitor_designation=data.get('designation', ''),
            verified_at=timezone.now(),
        )
        
        VisitorLog.objects.create(
            session=session,
            action='manual_checkin',
            details={'source': 'manual_entry'}
        )
        
        # Sync to Google Sheets
        sync_to_google_sheets(session)
        
        logger.info(f"Manual check-in successful: {session.txn_id}")
        
        return Response({
            'success': True,
            'txnId': str(session.txn_id),
            'status': 'verified',
            'verificationType': 'manual',
        })
        
    except Exception as e:
        logger.error(f"Manual check-in failed: {e}")
        return Response(
            {'success': False, 'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
def ocr_extract(request):
    """
    Extract text from image using Gemini AI.
    Used for business card/ID scanning fallback.
    """
    try:
        data = request.data
        image_data = data.get('image', '')
        
        if not image_data:
            return Response(
                {'success': False, 'error': 'No image data provided'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        gemini_api_key = settings.GEMINI_API_KEY
        
        if not gemini_api_key:
            logger.warning("Gemini API key not configured")
            return Response(
                {'success': False, 'error': 'OCR service not configured'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        
        # Remove data URL prefix if present
        if ',' in image_data:
            image_data = image_data.split(',')[1]
        
        logger.info("Starting OCR extraction with Gemini API")
        logger.info(f"API Key (first 10 chars): {gemini_api_key[:10]}...")
        
        # Call Gemini API - using gemini-2.0-flash-001 model
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={gemini_api_key}"
        
        payload = {
            "contents": [{
                "parts": [
                    {
                        "text": """You are an OCR assistant. Extract contact information from this business card or ID image.

Return ONLY a valid JSON object with these exact fields:
{
  "name": "Full name of the person",
  "mobile": "Phone number (digits only, no spaces or dashes)",
  "email": "Email address",
  "designation": "Job title or designation",
  "company": "Company or organization name"
}

If any field is not visible or unclear, use an empty string "".
Return ONLY the JSON object, no explanations or markdown."""
                    },
                    {
                        "inline_data": {
                            "mime_type": "image/jpeg",
                            "data": image_data
                        }
                    }
                ]
            }]
        }
        
        logger.info(f"Sending request to: {url[:60]}...")
        response = requests.post(url, json=payload, timeout=30)
        response.raise_for_status()
        
        result = response.json()
        
        # Extract text from Gemini response
        text = result.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '{}')
        
        # Clean up response (remove markdown code blocks if present)
        text = text.strip()
        if text.startswith('```'):
            text = text.split('\n', 1)[1]
        if text.endswith('```'):
            text = text.rsplit('\n', 1)[0]
        text = text.replace('```json', '').replace('```', '').strip()
        
        # Parse JSON
        extracted = json.loads(text)
        
        logger.info(f"OCR extraction successful: {extracted.get('name', 'Unknown')}")
        
        return Response({
            'success': True,
            'data': extracted
        })
        
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse OCR response: {e}")
        return Response(
            {'success': False, 'error': 'Failed to parse extracted data'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    except requests.RequestException as e:
        logger.error(f"Gemini API request failed: {e}")
        return Response(
            {'success': False, 'error': 'OCR service unavailable'},
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )
    except Exception as e:
        logger.error(f"OCR extraction failed: {e}")
        return Response(
            {'success': False, 'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


def notify_session_update(txn_id, data):
    """Send WebSocket notification for session update"""
    try:
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f"session_{txn_id}",
            {
                "type": "session_update",
                "data": data
            }
        )
        logger.info(f"WebSocket notification sent for session: {txn_id}")
    except Exception as e:
        logger.error(f"WebSocket notification failed: {e}")


def sync_to_google_sheets(session, retry_count=0):
    """
    Sync visitor data to Google Sheets via Apps Script.
    Robust implementation with retries and comprehensive logging.
    """
    import threading
    
    google_sheet_url = settings.GOOGLE_SHEET_URL
    max_retries = 3
    
    if not google_sheet_url:
        logger.warning("=" * 50)
        logger.warning("GOOGLE SHEETS SYNC SKIPPED - URL NOT CONFIGURED")
        logger.warning("Set GOOGLE_SHEET_URL in .env to enable syncing")
        logger.warning("=" * 50)
        return False
    
    def do_sync():
        nonlocal retry_count
        try:
            # Build payload with all visitor data
            payload = {
                'name': session.visitor_name or '',
                'mobile': session.visitor_mobile or '',
                'email': session.visitor_email or '',
                'designation': session.visitor_designation or '',
                'company': session.company or '',
                'purpose': session.purpose or '',
                'hostName': session.host_name or '',
                'hostEmail': session.host_email or '',
                'branchName': session.branch_name or '',
                'verifiedViaAadhaar': session.verification_type == 'aadhaar',
                'timestamp': session.verified_at.isoformat() if session.verified_at else datetime.now().isoformat(),
            }
            
            logger.info("=" * 50)
            logger.info("GOOGLE SHEETS SYNC - STARTING")
            logger.info(f"Session: {session.txn_id}")
            logger.info(f"Visitor: {payload['name']} | Mobile: {payload['mobile']}")
            logger.info(f"Host: {payload['hostName']} | Branch: {payload['branchName']}")
            logger.info(f"Verified via Aadhaar: {payload['verifiedViaAadhaar']}")
            logger.info(f"URL: {google_sheet_url[:50]}...")
            logger.info("=" * 50)
            
            # Make the POST request with longer timeout
            response = requests.post(
                google_sheet_url, 
                json=payload, 
                timeout=30,
                headers={'Content-Type': 'application/json'}
            )
            
            logger.info(f"Response Status: {response.status_code}")
            
            # Handle redirect (Google Apps Script often redirects)
            if response.status_code in [302, 301]:
                redirect_url = response.headers.get('Location')
                if redirect_url:
                    logger.info(f"Following redirect to: {redirect_url[:50]}...")
                    response = requests.get(redirect_url, timeout=30)
            
            if response.status_code == 200:
                logger.info("✅ GOOGLE SHEETS SYNC SUCCESSFUL")
                try:
                    response_data = response.json()
                    logger.info(f"Response: {response_data}")
                except:
                    logger.info(f"Response text: {response.text[:200]}")
                
                # Log the sync in the database
                from .models import VisitorLog
                VisitorLog.objects.create(
                    session=session,
                    action='google_sheets_sync',
                    details={'status': 'success', 'response_code': response.status_code}
                )
                return True
            else:
                logger.warning(f"⚠️ Google Sheets sync returned status {response.status_code}")
                logger.warning(f"Response: {response.text[:500]}")
                
                # Retry on failure
                if retry_count < max_retries:
                    logger.info(f"Retrying... ({retry_count + 1}/{max_retries})")
                    import time
                    time.sleep(2)  # Wait before retry
                    return sync_to_google_sheets(session, retry_count + 1)
                return False
                
        except requests.Timeout:
            logger.error("❌ Google Sheets sync TIMEOUT")
            if retry_count < max_retries:
                logger.info(f"Retrying after timeout... ({retry_count + 1}/{max_retries})")
                import time
                time.sleep(2)
                return sync_to_google_sheets(session, retry_count + 1)
            return False
            
        except requests.ConnectionError as e:
            logger.error(f"❌ Google Sheets CONNECTION ERROR: {e}")
            return False
            
        except Exception as e:
            logger.error(f"❌ Google Sheets sync FAILED: {type(e).__name__}: {e}")
            import traceback
            logger.error(traceback.format_exc())
            return False
    
    # Run sync in background thread to not block the response
    thread = threading.Thread(target=do_sync)
    thread.daemon = True
    thread.start()
    
    return True  # Return immediately, sync happens in background
