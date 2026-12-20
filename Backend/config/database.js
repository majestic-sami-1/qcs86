const mongoose = require('mongoose');

async function connectDatabase() {
    const uri = process.env.MONGO_URI;
    if (!uri) {
        throw new Error('Set MONGO_URI in Backend/.env to connect to MongoDB.');
    }

    await mongoose.connect(uri);
    console.log('Connected to MongoDB.');
}

module.exports = connectDatabase;
