(() => {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const message = document.getElementById('auth-message');
    const registerPrompt = document.getElementById('register-prompt');
    const userRoleButton = document.getElementById('user-role');
    const adminRoleButton = document.getElementById('admin-role');
    let role = new URLSearchParams(window.location.search).get('role') === 'admin' ? 'admin' : 'user';

    function showMessage(text) {
        message.textContent = text;
    }

    function setRole(nextRole) {
        role = nextRole;
        const isUser = role === 'user';
        userRoleButton.className = `rounded-lg px-3 py-2 text-sm font-semibold ${isUser ? 'bg-white text-blue-700 shadow' : 'text-slate-600'}`;
        adminRoleButton.className = `rounded-lg px-3 py-2 text-sm font-semibold ${isUser ? 'text-slate-600' : 'bg-white text-blue-700 shadow'}`;
        registerPrompt.classList.toggle('hidden', !isUser);
        registerForm.classList.add('hidden');
        loginForm.classList.remove('hidden');
        showMessage('');
    }

    async function request(path, body) {
        return CourseApi.request(`/auth/${path}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
    }

    function goToDashboard(user) {
        window.location.replace(CourseApi.frontendUrl(user.role === 'admin' ? '/admin.html' : '/user.html'));
    }

    userRoleButton.addEventListener('click', () => setRole('user'));
    adminRoleButton.addEventListener('click', () => setRole('admin'));
    document.getElementById('show-register').addEventListener('click', () => {
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
        showMessage('');
    });
    document.getElementById('show-login').addEventListener('click', () => {
        registerForm.classList.add('hidden');
        loginForm.classList.remove('hidden');
        showMessage('');
    });

    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const formData = new FormData(loginForm);
        try {
            const result = await request('login', {
                username: formData.get('username'),
                password: formData.get('password'),
                role
            });
            goToDashboard(result.user);
        } catch (error) {
            showMessage(error.message);
        }
    });

    registerForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const formData = new FormData(registerForm);
        try {
            const result = await request('register', {
                name: formData.get('name'),
                email: formData.get('email'),
                password: formData.get('password')
            });
            goToDashboard(result.user);
        } catch (error) {
            showMessage(error.message);
        }
    });

    setRole(role);
    CourseApi.request('/auth/me')
        .then((result) => {
            if (result?.user) goToDashboard(result.user);
        })
        .catch((error) => {
            if (error.status !== 401) showMessage(`Unable to check your session: ${error.message}`);
        });
})();
