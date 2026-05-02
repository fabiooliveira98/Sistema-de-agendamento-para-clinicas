const express = require('express');
const { createAppointment, getMyAppointments } = require('../controllers/appointment.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

// Todas as rotas de agendamento exigem que o usuário esteja logado (protect)
router.use(protect);

router.post('/', createAppointment);
router.get('/', getMyAppointments);

module.exports = router;
