/**
 * MCCIA Visitor Management System
 * Main Server Entry Point
 * 
 * Uses Aadhaar Verifiable Credential Cross-Device Flow
 * for secure visitor identity verification.
 */

require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

// Import routes
const apiRoutes = require('./routes/api');

// Create Express app
const app = express();
const server = http.createServer(app);

// Create Socket.io server
const allowedOrigins = process.env.NODE_ENV === 'production'
    ? [process.env.DOMAIN ? `https://${process.env.DOMAIN}` : '']
    : ['http://localhost:3000', 'http://127.0.0.1:3000'];

if (process.env.CALLBACK_URL) {
    try {
        const url = new URL(process.env.CALLBACK_URL);
        allowedOrigins.push(url.origin);
    } catch (e) {
        console.error('Invalid CALLBACK_URL format for CORS setup');
    }
}

const io = new Server(server, {
    cors: {
        origin: allowedOrigins.filter(Boolean),
        methods: ['GET', 'POST']
    }
});

// Store io instance in app for access in routes
app.set('io', io);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Set view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api', apiRoutes);

// Main kiosk page
app.get('/', (req, res) => {
    res.render('index', {
        title: 'MCCIA Visitor Management',
        callbackUrl: process.env.CALLBACK_URL || `http://localhost:${process.env.PORT || 3000}/api/callback`
    });
});

// Socket.io connection handling
io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);

    // Join a room for specific transaction
    socket.on('join_session', (txnId) => {
        socket.join(`session:${txnId}`);
        console.log(`Socket ${socket.id} joined session: ${txnId}`);
    });

    // Leave session room
    socket.on('leave_session', (txnId) => {
        socket.leave(`session:${txnId}`);
        console.log(`Socket ${socket.id} left session: ${txnId}`);
    });

    socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    const fs = require('fs');
    const hasPrivateKey = fs.existsSync(path.join(__dirname, 'keys/private.pem'));
    const hasGeminiKey = !!process.env.GEMINI_API_KEY;
    const hasGoogleSheets = !!process.env.GOOGLE_SHEET_URL;

    console.log(`
╔══════════════════════════════════════════════════════════════════╗
║         MCCIA Visitor Management System                          ║
║         Aadhaar Verifiable Credential Integration                ║
╠══════════════════════════════════════════════════════════════════╣
║  🌐 Server URL:     http://localhost:${PORT}                            ║
║  📡 Callback URL:   ${(process.env.CALLBACK_URL || 'Not configured').substring(0, 45).padEnd(45)}║
╠══════════════════════════════════════════════════════════════════╣
║  Configuration Status:                                           ║
║    ${hasPrivateKey ? '✅' : '❌'} RSA Private Key    ${hasPrivateKey ? 'Loaded' : 'Missing (run: npm run generate-keys)'}       ║
║    ${hasGeminiKey ? '✅' : '❌'} Gemini API Key     ${hasGeminiKey ? 'Configured (OCR enabled)' : 'Not set (OCR disabled)'}      ║
║    ${hasGoogleSheets ? '✅' : '❌'} Google Sheets     ${hasGoogleSheets ? 'Configured' : 'Not configured'}                           ║
╠══════════════════════════════════════════════════════════════════╣
║  Endpoints:                                                      ║
║    GET  /                    - Kiosk UI                          ║
║    GET  /api/health          - Health check                      ║
║    GET  /api/config          - Get branches & employees          ║
║    POST /api/start-checkin   - Start Aadhaar check-in            ║
║    POST /api/manual-checkin  - Manual entry check-in             ║
║    POST /api/ocr-extract     - OCR business card extraction      ║
║    POST /api/callback        - Aadhaar app callback              ║
╚══════════════════════════════════════════════════════════════════╝
    `);
});

module.exports = { app, server, io };
