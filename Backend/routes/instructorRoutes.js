const express = require('express');
const controller = require('../controllers/instructorController');
const { requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();
const requireAdmin = requireRole('admin');

router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', requireAdmin, upload.single('image'), controller.create);
router.put('/:id', requireAdmin, upload.single('image'), controller.update);
router.delete('/:id', requireAdmin, controller.remove);

module.exports = router;
