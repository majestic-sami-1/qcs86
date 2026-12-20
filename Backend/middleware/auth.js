function requireAuth(req, res, next) {
    const cookie = req.signedCookies?.['qcs86.auth'];
    if (typeof cookie !== 'string') {
        return res.status(401).json({ error: 'Please log in to continue.' });
    }

    let auth;
    try {
        auth = JSON.parse(cookie);
    } catch {
        return res.status(401).json({ error: 'Please log in to continue.' });
    }

    if (
        !auth.user ||
        !Number.isFinite(auth.expiresAt) ||
        auth.expiresAt <= Date.now() ||
        typeof auth.user.id !== 'string' ||
        typeof auth.user.name !== 'string' ||
        typeof auth.user.email !== 'string' ||
        !['user', 'admin'].includes(auth.user.role)
    ) {
        return res.status(401).json({ error: 'Please log in to continue.' });
    }
    req.user = auth.user;
    return next();
}

function requireRole(role) {
    return (req, res, next) => requireAuth(req, res, () => {
        if (req.user.role !== role) {
            return res.status(403).json({ error: 'You do not have permission to perform this action.' });
        }
        return next();
    });
}

module.exports = { requireAuth, requireRole };
