const mongoose = require('mongoose');

const instructorSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, trim: true, lowercase: true, maxlength: 200, default: '' },
    specialty: { type: String, trim: true, maxlength: 120, default: '' },
    bio: { type: String, trim: true, maxlength: 2000, default: '' },
    image: { type: String, default: '' }
}, { timestamps: true});

module.exports = mongoose.model('Instructor', instructorSchema);
