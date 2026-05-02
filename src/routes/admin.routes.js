const express = require('express');
const { getAllAppointments, updateAppointmentStatus } = require('../controllers/appointment.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// Todas as rotas de admin exigem estar logado E ter a role 'admin'
router.use(protect);
router.use(authorize('admin'));

router.get('/appointments', getAllAppointments);
router.patch('/appointments/:id/status', updateAppointmentStatus);

module.exports = router;
