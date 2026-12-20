(() => {
    async function loadAccount() {
        const { user } = await CourseApi.request('/auth/me');
        if (user.role !== 'user') {
            window.location.replace(CourseApi.frontendUrl('/admin.html'));
            return;
        }
        document.getElementById('user-name').textContent = user.name;
        document.getElementById('user-email').textContent = user.email;
    }

    document.getElementById('logout').addEventListener('click', async () => {
        try {
            await CourseApi.request('/auth/logout', { method: 'POST' });
            window.location.replace(CourseApi.frontendUrl('/login.html'));
        } catch {
            document.getElementById('user-email').textContent = 'Unable to log out. Please try again.';
        }
    });
    loadAccount().catch(() => window.location.replace(CourseApi.frontendUrl('/login.html?role=user')));
})();
