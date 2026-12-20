const path = require('node:path');
const multer = require('multer');

const uploadPath = path.resolve(__dirname, '..', 'uploads');
let uploadNumber = 0;

const upload = multer({
    storage: multer.diskStorage({
        destination: uploadPath,
        filename: (req, file, callback) => {
            const extension = path.extname(file.originalname).toLowerCase();
            callback(null, `${Date.now()}-${process.pid}-${uploadNumber++}${extension}`);
        }
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        if (!file.mimetype.startsWith('image/')) {
            return callback(new Error('Only image files are allowed'));
        }
        callback(null, true);
    }
});

module.exports = upload;
