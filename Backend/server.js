require('dotenv').config();

const path = require('node:path');
const express = require('express');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const connectDatabase = require('./config/database');
const authRoutes = require('./routes/authRoutes');
const courseRoutes = require('./routes/courseRoutes');
const instructorRoutes = require('./routes/instructorRoutes');

const app = express();
const port = 3000;
const cookieSecret = process.env.COOKIE_SECRET || '';
const uploadsPath = path.join(__dirname, 'uploads');
const allowedOrigins = new Set(
    (process.env.FRONTEND_ORIGINS || 'http://127.0.0.1:5500,http://localhost:5500')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
);

app.use(express.json());
app.use(cookieParser(cookieSecret));
app.use((req, res, next) => {
    const origin = req.get('Origin');
    const sameOrigin = origin && origin === `${req.protocol}://${req.get('host')}`;
    const requestedMethod = req.method === 'OPTIONS'
        ? req.get('Access-Control-Request-Method')
        : req.method;
    const isAuthRoute = req.path === '/api/auth' || req.path.startsWith('/api/auth/');
    const isPublicRead = ['GET', 'HEAD'].includes(requestedMethod) && !isAuthRoute;
    const isTrustedOrigin = sameOrigin || allowedOrigins.has(origin);

    if (origin && !isPublicRead && !isTrustedOrigin) {
        return res.status(403).json({ error: 'Origin not allowed.' });
    }

    if (origin) {
        res.setHeader('Access-Control-Allow-Origin', isTrustedOrigin ? origin : '*');
        if (isTrustedOrigin) {
            res.setHeader('Access-Control-Allow-Credentials', 'true');
            res.setHeader('Vary', 'Origin');
        }
    }

    if (req.method === 'OPTIONS') {
        if (isTrustedOrigin) {
            res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        } else {
            res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,OPTIONS');
        }
        return res.sendStatus(204);
    }
    next();
});
app.use('/uploads', express.static(uploadsPath));
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/instructors', instructorRoutes);
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

async function start() {
    await connectDatabase();
    app.listen(port, () => {
        console.log(`Course publishing app listening on http://localhost:${port}`);
    });
}

start().catch((error) => {
    console.error('Failed to start the application:', error.message);
    mongoose.disconnect().finally(() => {
        process.exitCode = 1;
    });
});