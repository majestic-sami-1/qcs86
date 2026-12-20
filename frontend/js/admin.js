(() => {
    const message = document.getElementById('admin-message');
    const courseForm = document.getElementById('course-form');
    const instructorForm = document.getElementById('instructor-form');
    const courseList = document.getElementById('admin-courses');
    const instructorList = document.getElementById('admin-instructors');
    const instructorSelect = courseForm.elements.instructorId;
    let courses = [];
    let instructors = [];

    function showMessage(text, isError = false) {
        message.textContent = text;
        message.className = `rounded p-4 shadow ${isError ? 'bg-red-100 text-red-800' : 'bg-white text-slate-800'}`;
    }
    async function request(path, options = {}) {
        return CourseApi.request(path, options);
    }

    function render() {
        courseList.replaceChildren();
        courses.forEach((course) => {
            const row = document.createElement('article');
            row.className = 'flex flex-wrap items-center justify-between gap-3 rounded border p-3';
            row.innerHTML = `<div><h3 class="font-semibold">${CourseApi.escape(course.title)}</h3><p class="text-sm text-slate-600">${CourseApi.escape(course.category)} · ${CourseApi.escape(course.status)} · ${CourseApi.escape(course.instructor?.name || 'No instructor')}</p></div><div class="flex gap-2"><button type="button" data-edit-course="${CourseApi.escape(course.id)}" class="rounded border px-3 py-1">Edit</button><button type="button" data-delete-course="${CourseApi.escape(course.id)}" class="rounded bg-red-700 px-3 py-1 text-white">Delete</button></div>`;
            courseList.append(row);
        });
        if (!courses.length) courseList.textContent = 'No courses yet.';

        instructorList.replaceChildren();
        instructors.forEach((instructor) => {
            const row = document.createElement('article');
            row.className = 'flex flex-wrap items-center justify-between gap-3 rounded border p-3';
            row.innerHTML = `<div><h3 class="font-semibold">${CourseApi.escape(instructor.name)}</h3><p class="text-sm text-slate-600">${CourseApi.escape(instructor.specialty || 'No specialty')}${instructor.email ? ` · ${CourseApi.escape(instructor.email)}` : ''}</p></div><div class="flex gap-2"><button type="button" data-edit-instructor="${CourseApi.escape(instructor.id)}" class="rounded border px-3 py-1">Edit</button><button type="button" data-delete-instructor="${CourseApi.escape(instructor.id)}" class="rounded bg-red-700 px-3 py-1 text-white">Delete</button></div>`;
            instructorList.append(row);
        });
        if (!instructors.length) instructorList.textContent = 'No instructors yet.';

        const selected = instructorSelect.value;
        instructorSelect.replaceChildren(new Option('No instructor', ''));
        instructors.forEach((instructor) => instructorSelect.add(new Option(instructor.name, instructor.id)));
        instructorSelect.value = selected;
    }

    async function load() {
        try {
            [courses, instructors] = await Promise.all([
                CourseApi.request('/courses'),
                CourseApi.request('/instructors')
            ]);
            render();
        } catch (error) {
            showMessage(error.message, true);
        }
    }

    function resetForm(form, type) {
        form.reset();
        form.dataset.recordId = '';
        form.querySelector(`[data-cancel="${type}"]`).classList.add('hidden');
        if (type === 'course') form.elements.price.value = '0';
    }

    function fillCourse(course) {
        for (const field of ['title', 'description', 'category', 'instructorId', 'duration', 'level', 'status', 'price']) {
            courseForm.elements[field].value = course[field] ?? (field === 'price' ? 0 : '');
        }
        courseForm.elements.image.value = '';
        courseForm.dataset.recordId = course.id;
        courseForm.querySelector('[data-cancel="course"]').classList.remove('hidden');
        courseForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function fillInstructor(instructor) {
        for (const field of ['name', 'email', 'specialty', 'bio']) {
            instructorForm.elements[field].value = instructor[field] || '';
        }
        instructorForm.elements.image.value = '';
        instructorForm.dataset.recordId = instructor.id;
        instructorForm.querySelector('[data-cancel="instructor"]').classList.remove('hidden');
        instructorForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    async function save(form, type, collection) {
        const id = form.dataset.recordId;
        const body = new FormData(form);
        if (!body.get('image')?.size) body.delete('image');
        try {
            await request(`/${collection}${id ? `/${encodeURIComponent(id)}` : ''}`, {
                method: id ? 'PUT' : 'POST',
                body
            });
            resetForm(form, type);
            showMessage(`${type === 'course' ? 'Course' : 'Instructor'} saved.`);
            await load();
        } catch (error) {
            showMessage(error.message, true);
        }
    }

    document.getElementById('logout').addEventListener('click', async () => {
        try {
            await CourseApi.request('/auth/logout', { method: 'POST' });
            window.location.replace(CourseApi.frontendUrl('/login.html'));
        } catch (error) {
            showMessage(error.message, true);
        }
    });
    courseForm.addEventListener('submit', (event) => {
        event.preventDefault();
        save(courseForm, 'course', 'courses');
    });
    instructorForm.addEventListener('submit', (event) => {
        event.preventDefault();
        save(instructorForm, 'instructor', 'instructors');
    });
    document.querySelectorAll('[data-cancel]').forEach((button) => {
        button.addEventListener('click', () => resetForm(button.closest('form'), button.dataset.cancel));
    });
    courseList.addEventListener('click', async (event) => {
        const editId = event.target.dataset.editCourse;
        const deleteId = event.target.dataset.deleteCourse;
        if (editId) fillCourse(courses.find((course) => course.id === editId));
        if (deleteId && confirm('Delete this course?')) {
            try {
                await request(`/courses/${encodeURIComponent(deleteId)}`, { method: 'DELETE' });
                showMessage('Course deleted.');
                await load();
            } catch (error) {
                showMessage(error.message, true);
            }
        }
    });
    instructorList.addEventListener('click', async (event) => {
        const editId = event.target.dataset.editInstructor;
        const deleteId = event.target.dataset.deleteInstructor;
        if (editId) fillInstructor(instructors.find((instructor) => instructor.id === editId));
        if (deleteId && confirm('Delete this instructor?')) {
            try {
                await request(`/instructors/${encodeURIComponent(deleteId)}`, { method: 'DELETE' });
                showMessage('Instructor deleted.');
                await load();
            } catch (error) {
                showMessage(error.message, true);
            }
        }
    });
    CourseApi.request('/auth/me')
        .then(({ user }) => {
            if (user.role !== 'admin') {
                window.location.replace(CourseApi.frontendUrl('/user.html'));
                return;
            }
            document.getElementById('admin-email').textContent = user.email;
            load();
        })
        .catch(() => window.location.replace(CourseApi.frontendUrl('/login.html?role=admin')));
})();
