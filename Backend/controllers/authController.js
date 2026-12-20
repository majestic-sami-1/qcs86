const bcrypt = require('bcryptjs');
const User = require('../models/userModel');

const authCookie = 'qcs86.auth';
const cookieMaxAge = 8 * 60 * 60 * 1000;

function isValidEmail(email) {
    if (typeof email !== 'string' || email.includes(' ')) return false;
    const atIndex = email.indexOf('@');
    if (atIndex <= 0 || atIndex !== email.lastIndexOf('@')) return false;
    const domain = email.slice(atIndex + 1);
    const dotIndex = domain.lastIndexOf('.');
    return dotIndex > 0 && dotIndex < domain.length - 1;
}

function normalizeEmail(email) {
    return email.trim().toLowerCase();
}

function hashPassword(password) {
    return bcrypt.hash(password, 10);
}

function verifyPassword(password, passwordHash) {
    return bcrypt.compare(password, passwordHash);
}

function publicUser(user) {
    return { id: user.id, name: user.name, email: user.email, role: user.role };
}

function formatUser(user) {
    return {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        passwordHash: user.passwordHash
    };
}

async function findUserByEmail(email) {
    const user = await User.findOne({ email: normalizeEmail(email) })
        .select('+passwordHash')
        .lean();
    return user ? formatUser(user) : null;
}

async function createUser({ name, email, password }) {
    const passwordHash = await hashPassword(password);
    try {
        const user = await User.create({
            name: name.trim(),
            email: normalizeEmail(email),
            role: 'user',
            passwordHash 
        });
        return formatUser(user);
    } catch (error) {
        if (error.code === 11000) return null;
        throw error;
    }
}

async function register(req, res, next) {
    try {
        const { name, email, password } = req.body || {};
        if (
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !name.trim() ||
            name.trim().length > 100 ||
            email.trim().length > 254 ||
            !isValidEmail(email.trim()) ||
            password.length < 8 ||
            password.length > 72
        ) {
            return res.status(400).json({ error: 'Enter a name, valid email, and password of 8 to 72 characters.' });
        }

        const user = await createUser({ name, email, password });
        if (!user) return res.status(409).json({ error: 'An account with this email already exists.' });
        const safeUser = publicUser(user);
        res.cookie(authCookie, JSON.stringify({
            user: safeUser,
            expiresAt: Date.now() + cookieMaxAge
        }), {
            httpOnly: true,
            maxAge: cookieMaxAge,
            sameSite: 'lax',
            secure: false,
            signed: true
        });
        res.json({ user: safeUser });
    } catch (error) {
        next(error);
    }
}

async function login(req, res, next) {
    try {
        const { email, username, password, role } = req.body || {};
        const identifier = typeof username === 'string' ? username : email;
        if (
            typeof identifier !== 'string' ||
            !identifier.trim() ||
            identifier.trim().length > 254 ||
            typeof password !== 'string' ||
            password.length > 128 ||
            !['user', 'admin'].includes(role) ||
            (role === 'user' && !isValidEmail(identifier.trim()))
        ) {
            return res.status(400).json({ error: 'Enter a valid username or email, password, and account type.' });
        }
        let user;
        if (role === 'admin') {
            const adminUsername = process.env.ADMIN_USERNAME || '';
            const adminPassword = process.env.ADMIN_PASSWORD || '';
            if (
                identifier.trim().toLowerCase() === adminUsername.trim().toLowerCase() &&
                password === adminPassword
            ) {
                user = {
                    id: 'admin',
                    name: 'Administrator',
                    email: adminUsername.trim().toLowerCase(),
                    role: 'admin'
                };
            }
        } else {
            const account = await findUserByEmail(identifier);
            if (await verifyPassword(password, account.passwordHash)) {
                user = account;
            }
        }

        if (!user) return res.status(401).json({ error: 'Email or password is incorrect for this account type.' });
        const safeUser = publicUser(user);
        res.cookie(authCookie, JSON.stringify({
            user: safeUser,
            expiresAt: Date.now() + cookieMaxAge
        }), {
            httpOnly: true,
            maxAge: cookieMaxAge,
            sameSite: 'lax',
            secure: false,
            signed: true
        });
        res.json({ user: safeUser });
    } catch (error) {
        next(error);
    }
}

function logout(req, res) {
    res.clearCookie(authCookie, {
        httpOnly: true,
        path: '/',
        sameSite: 'lax',
        secure: false
    });
    res.status(204).end();
}

function me(req, res) {
    res.json({ user: publicUser(req.user) });
}

module.exports = {
    hashPassword,
    isValidEmail,
    login,
    logout,
    me,
    normalizeEmail,
    register,
    verifyPassword
};
