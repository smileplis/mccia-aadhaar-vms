# MCCIA Visitor Management System (Django)

Secure visitor check-in using Aadhaar Verifiable Credentials with Django and Channels.

## Quick Start

```bash
cd django_vms
source venv/bin/activate
python manage.py runserver 8000
```

Visit: http://localhost:8000

## Features

- **Aadhaar Verification** - QR-based secure identity verification
- **Manual Entry Fallback** - OCR-powered business card scanning
- **Real-time Updates** - Django Channels WebSocket support
- **Email Notifications** - Host notification via Google Apps Script
- **Google Sheets Sync** - Automatic visitor logging

## Project Structure

```
django_vms/
├── aadhaar_vms/           # Django project settings
│   ├── settings.py        # Configuration
│   ├── asgi.py            # ASGI + Channels config
│   └── urls.py            # Main URL routing
├── visitor/               # Main app
│   ├── models.py          # VisitorSession, VisitorLog
│   ├── views.py           # API endpoints
│   ├── urls.py            # API routing
│   ├── consumers.py       # WebSocket consumer
│   ├── routing.py         # WebSocket routing
│   └── utils/             # Aadhaar utilities
│       ├── aadhaar_compression.py
│       └── sd_jwt_verifier.py
├── templates/             # Django templates
├── static/                # CSS, images
├── data/                  # config.json
└── requirements.txt
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health/` | GET | Health check |
| `/api/config/` | GET | Get branches, employees, purposes |
| `/api/employees/<branch_id>/` | GET | Filter employees by branch |
| `/api/start-checkin/` | POST | Start Aadhaar verification |
| `/api/manual-checkin/` | POST | Manual entry check-in |
| `/api/ocr-extract/` | POST | Extract data via Gemini OCR |
| `/api/callback/` | POST | UIDAI callback endpoint |

## Configuration

Edit `.env` file:

```env
DJANGO_SECRET_KEY=your-secret-key
CALLBACK_URL=https://your-domain.com/api/callback/
GEMINI_API_KEY=your-gemini-key
GOOGLE_SHEET_URL=your-apps-script-url
```

## Integration with Existing Django

To integrate as an app into your existing Django project:

1. Copy the `visitor/` folder to your project
2. Add to `INSTALLED_APPS`: `'visitor'`, `'channels'`, `'rest_framework'`
3. Update `ASGI_APPLICATION` and `CHANNEL_LAYERS`
4. Include URLs: `path('vms/', include('visitor.urls'))`
5. Copy templates and static files
6. Run migrations

## Production Deployment

```bash
# Install production dependencies
pip install gunicorn uvicorn

# Run with Daphne (ASGI)
daphne -b 0.0.0.0 -p 8000 aadhaar_vms.asgi:application

# Or with Uvicorn
uvicorn aadhaar_vms.asgi:application --host 0.0.0.0 --port 8000
```

## License

© 2025 MCCIA. All rights reserved.
