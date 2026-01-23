# MCCIA Visitor Management System

A secure, web-based Visitor Management System that uses **Aadhaar Verifiable Credentials** for seamless visitor identity verification.

## Features

- **QR-based Check-in**: Visitors scan a QR code with their Aadhaar App
- **Real-time Verification**: Instant updates via WebSockets when verification completes
- **Secure**: Uses UIDAI's SD-JWT specification for cryptographic verification
- **Kiosk-friendly UI**: Full-screen interface optimized for tablets/iPads

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Generate RSA Keys (if not already present)

```bash
npm run generate-keys
```

### 3. Configure Environment

Copy `.env.example` to `.env` and update:

```bash
cp .env.example .env
```

For production, update:
- `CALLBACK_URL`: Your public domain URL for receiving Aadhaar app callbacks
- `DOMAIN`: Your domain name

### 4. Start Server

```bash
npm start
# or for development
npm run dev
```

### 5. Open Kiosk

Navigate to `http://localhost:3000` in your browser.

## How It Works

1. **Kiosk displays QR code** containing a compressed JWT with requested data scopes
2. **Visitor scans with Aadhaar App** and authenticates via face verification
3. **UIDAI sends SD-JWT** to our callback endpoint with verified credentials
4. **Real-time update** displays visitor's name and photo on the kiosk

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/generate-qr` | Generate new QR session |
| GET | `/api/session/:txnId` | Get session status |
| POST | `/api/callback` | Receive SD-JWT from Aadhaar app |
| POST | `/api/mock-callback` | Dev: Simulate verification |
| GET | `/api/health` | Health check |

## Development

### Testing Mock Verification

1. Open the kiosk UI at `http://localhost:3000`
2. Click the 🛠️ button in bottom-right corner
3. Click "Mock Verify" to simulate a successful verification

### Exposing for Testing

For testing with actual Aadhaar app, expose your local server:

```bash
# Using ngrok
ngrok http 3000

# Update .env with the ngrok URL
CALLBACK_URL=https://your-ngrok-url.ngrok.io/api/callback
```

## Tech Stack

- **Backend**: Node.js, Express.js
- **Real-time**: Socket.io
- **Templating**: EJS
- **QR Compression**: JWT + Gzip + BigInt (per UIDAI spec)
- **Verification**: SD-JWT with SHA-256 disclosure hashing

## Project Structure

```
aadhar/
├── server.js              # Main entry point
├── package.json           # Dependencies
├── .env                   # Environment config
├── keys/
│   ├── private.pem        # RSA private key
│   └── public.pem         # RSA public key
├── utils/
│   ├── aadhaar-compression.js  # QR payload generator
│   └── sd-jwt-verifier.js      # SD-JWT verification
├── routes/
│   └── api.js             # API endpoints
├── views/
│   └── index.ejs          # Kiosk UI
└── public/
    └── style.css          # Styling
```

## Production Notes

- Replace development RSA keys with UIDAI-issued credentials
- Use Redis for session storage instead of in-memory
- Configure proper AUA/SA codes from UIDAI
- Enable HTTPS for callback URL

## License

© 2025 MCCIA. All rights reserved.
