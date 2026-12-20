const Instructor = require('../models/instructorModel');
const Course = require('../models/courseModel');

function isValidEmail(email) {
    if (typeof email !== 'string' || email.includes(' ')) return false;
    const atIndex = email.indexOf('@');
    if (atIndex <= 0 || atIndex !== email.lastIndexOf('@')) return false;
    const domain = email.slice(atIndex + 1);
    const dotIndex = domain.lastIndexOf('.');
    return dotIndex > 0 && dotIndex < domain.length - 1;
}

function publicInstructor(instructor) {
    const { _id, ...data } = instructor;
    return { ...data, id: String(_id) };
}

function validateInstructor(data) {
    if (data.name !== undefined && !String(data.name).trim()) return 'name cannot be empty';
    if (!data.name) return 'name is required';
    if (data.email && !isValidEmail(data.email.trim())) return 'email must be valid';
    return null;
}

async function list(req, res, next) {
    try {
        const instructors = await Instructor.find().lean();
        res.json(instructors.map(publicInstructor));
    } catch (error) {
        next(error);
    }
}

async function getById(req, res, next) {
    try {
        const instructor = await Instructor.findById(req.params.id).lean();
        if (!instructor) return res.status(404).json({ error: 'Instructor not found' });
        res.json(publicInstructor(instructor));
    } catch (error) {
        next(error);
    }
}

async function create(req, res, next) {
    try {
        const data = { ...req.body };
        if (req.file) data.image = `/uploads/${req.file.filename}`;
        const error = validateInstructor(data);
        if (error) return res.status(400).json({ error });
        const instructor = await Instructor.create({
            name: data.name.trim(),
            email: String(data.email || '').trim(),
            specialty: String(data.specialty || '').trim(),
            bio: String(data.bio || '').trim(),
            image: data.image || ''
        });
        res.status(201).json(publicInstructor(instructor.toObject()));
    } catch (error) {
        next(error);
    }
}

async function update(req, res, next) {
    try {
        const existing = await Instructor.findById(req.params.id).lean();
        if (!existing) return res.status(404).json({ error: 'Instructor not found' });
        const data = { ...req.body };
        if (req.file) data.image = `/uploads/${req.file.filename}`;
        const merged = { ...existing, ...data };
        const error = validateInstructor(merged);
        if (error) return res.status(400).json({ error });
        const instructor = await Instructor.findByIdAndUpdate(req.params.id, {
            name: merged.name.trim(),
            email: String(merged.email || '').trim(),
            specialty: String(merged.specialty || '').trim(),
            bio: String(merged.bio || '').trim(),
            image: merged.image || ''
        }, { new: true, runValidators: true }).lean();
        res.json(publicInstructor(instructor));
    } catch (error) {
        next(error);
    }
}

async function remove(req, res, next) {
    try {
        const instructor = await Instructor.findById(req.params.id).lean();
        if (!instructor) return res.status(404).json({ error: 'Instructor not found' });
        if (await Course.exists({ instructorId: instructor._id })) {
            return res.status(409).json({ error: 'Reassign or remove this instructor’s courses first' });
        }
        await Instructor.findByIdAndDelete(instructor._id);
        res.status(204).end();
    } catch (error) {
        next(error);
    }
}

module.exports = { list, getById, create, update, remove };
