const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    category: { type: String, required: true, trim: true, maxlength: 100 },
    instructorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Instructor', default: null },
    duration: { type: String, trim: true, maxlength: 80, default: '' },
    level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
    status: { type: String, enum: ['Ongoing', 'Upcoming', 'Completed'], default: 'Upcoming' },
    price: { type: Number, min: 0, default: 0 },
    image: { type: String, default: '' }
}, { timestamps: true});

module.exports =  mongoose.model('Course', courseSchema);
