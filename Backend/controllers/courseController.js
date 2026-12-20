const Course = require('../models/courseModel');
const Instructor = require('../models/instructorModel');

const statuses = new Set(['Ongoing', 'Upcoming', 'Completed']);
const levels = new Set(['Beginner', 'Intermediate', 'Advanced']);

function validateCourse(data) {
    const errors = [];
    for (const key of ['title', 'description', 'category']) {
        if (!String(data[key] || '').trim()) errors.push(`${key} is required`);
    }
    if (data.status !== undefined && !statuses.has(data.status)) errors.push('status must be Ongoing, Upcoming, or Completed');
    if (data.level !== undefined && !levels.has(data.level)) errors.push('level must be Beginner, Intermediate, or Advanced');
    if (data.price !== undefined && (!Number.isFinite(Number(data.price)) || Number(data.price) < 0)) {
        errors.push('price must be a non-negative number');
    }
    if (data.instructorId !== undefined && typeof data.instructorId !== 'string') {
        errors.push('instructorId must be a string');
    }
    return errors;
}

function publicCourse(course) {
    const { _id, instructorId, ...data } = course;
    const instructor = instructorId && instructorId._id ? instructorId : null;
    return {
        ...data,
        id: String(_id),
        instructorId: instructor ? String(instructor._id) :'',
        instructor: instructor ? { id: String(instructor._id), name: instructor.name } : null
    };
}

async function findCourse(id) {
    return Course.findById(id).populate('instructorId', 'name').lean();
}

async function list(req, res, next) {
    try {
        const { category, status, search } = req.query;
        let courses = await Course.find().populate('instructorId', 'name').lean();
        if (category) courses = courses.filter((course) => course.category.toLowerCase() === String(category).toLowerCase());
        if (status) courses = courses.filter((course) => course.status === status);
        if (search) {
            const term = String(search).toLowerCase();
            courses = courses.filter((course) =>
                [course.title, course.description, course.category].some((value) => value.toLowerCase().includes(term))
            );
        }
        res.json(courses.map(publicCourse));
    } catch (error) {
        next(error);
    }
}

async function getById(req, res, next) {
    try {
        const course = await findCourse(req.params.id);
        if (!course) return res.status(404).json({ error: 'Course not found' });
        res.json(publicCourse(course));
    } catch (error) {
        next(error);
    }
}

async function create(req, res, next) {
    try {
        const data = { ...req.body };
        if (req.file) data.image = `/uploads/${req.file.filename}`;
        if (data.price !== undefined) data.price = Number(data.price);
        const errors = validateCourse(data);
        if (errors.length) return res.status(400).json({ error: errors.join('; ') });
        if (data.instructorId && !(await Instructor.findById(data.instructorId))) {
            return res.status(400).json({ error: 'Selected instructor does not exist' });
        }
        const course = await Course.create({
            title: data.title.trim(),
            description: data.description.trim(),
            category: data.category.trim(),
            instructorId: data.instructorId || null,
            duration: String(data.duration || '').trim(),
            level: data.level,
            status: data.status,
            price: data.price === undefined ? 0 : data.price,
            image: data.image || ''
        });
        res.status(201).json(publicCourse(await findCourse(course._id)));
    } catch (error) {
        next(error);
    }
}

async function update(req, res, next) {
    try {
        const existing = await Course.findById(req.params.id).lean();
        if (!existing) return res.status(404).json({ error: 'Course not found' });
        const data = { ...req.body };
        if (req.file) data.image = `/uploads/${req.file.filename}`;
        if (data.price !== undefined) data.price = Number(data.price);
        const merged = {
            ...existing,
            instructorId: existing.instructorId ? String(existing.instructorId) : '',
            ...data
        };
        const errors = validateCourse(merged);
        if (errors.length) return res.status(400).json({ error: errors.join('; ') });
        if (merged.instructorId && !(await Instructor.findById(merged.instructorId))) {
            return res.status(400).json({ error: 'Selected instructor does not exist' });
        }
        const course = await Course.findByIdAndUpdate(req.params.id, {
            title: merged.title.trim(),
            description: merged.description.trim(),
            category: merged.category.trim(),
            instructorId: merged.instructorId || null,
            duration: String(merged.duration || '').trim(),
            level: merged.level,
            status: merged.status,
            price: Number(merged.price || 0),
            image: merged.image || ''
        }, { new: true, runValidators: true }).populate('instructorId', 'name').lean();
        res.json(publicCourse(course));
    } catch (error) {
        next(error);
    }
}

async function remove(req, res, next) {
    try {
        const course = await Course.findByIdAndDelete(req.params.id);
        if (!course) return res.status(404).json({ error: 'Course not found' });
        res.status(204).end();
    } catch (error) {
        next(error);
    }
}

module.exports = { list, getById, create, update, remove };
