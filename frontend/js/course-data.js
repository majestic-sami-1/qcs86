const isStaticDevServer = window.location.port === '5500';
const backendOrigin = `${window.location.protocol === 'https:' ? 'https:' : 'http:'}//${window.location.hostname || 'localhost'}:3000`;
const frontendMarker = '/frontend/';
const frontendIndex = window.location.pathname.indexOf(frontendMarker);
const frontendPath = frontendIndex < 0
    ? ''
    : window.location.pathname.slice(0, frontendIndex + frontendMarker.length - 1);

window.CourseApi = {
    frontendBase: window.COURSE_FRONTEND_BASE || (
        isStaticDevServer && frontendPath ? `${window.location.origin}${frontendPath}` : window.location.origin
    ),
    base: window.COURSE_API_BASE || (isStaticDevServer ? `${backendOrigin}/api` : '/api'),
    frontendUrl(path) {
        const relativePath = path.startsWith('/') ? path.slice(1) : path;
        return new URL(relativePath, `${this.frontendBase}/`).href;
    },
    async request(path, options = {}) {
        const method = (options.method || 'GET').toUpperCase();
        const needsCredentials = path.startsWith('/auth/') || !['GET', 'HEAD'].includes(method);
        const response = await fetch(`${this.base}${path}`, {
            credentials: needsCredentials ? 'include' : 'omit',
            ...options
        });
        const payload = response.status === 204 ? null : await response.json();
        if (!response.ok) {
            const error = new Error(payload?.error || `Request failed (${response.status})`);
            error.status = response.status;
            throw error;
        }
        return payload;
    },
    asset(path) {
        if (
            !path ||
            path.startsWith('http://') ||
            path.startsWith('https://') ||
            !path.startsWith('/uploads/')
        ) return path;
        return `${new URL(this.base, window.location.href).origin}${path}`;
    },
    escape(value) {
        const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
        let escaped = '';
        for (const character of String(value ?? '')) {
            escaped += entities[character] || character;
        }
        return escaped;
    }
};
