const Appointment = require('../models/Appointment');

exports.createAppointment = async (req, res) => {
  try {
    const { date, notes } = req.body;

    if (!date) {
      return res.status(400).json({ success: false, error: 'Por favor, informe a data e hora desejada' });
    }

    const appointmentDate = new Date(date);

    // Validação extra: não permitir agendamentos no passado (opcional mas recomendado)
    if (appointmentDate < new Date()) {
      return res.status(400).json({ success: false, error: 'Não é possível agendar uma consulta no passado' });
    }

    // Regra de negócio: Conflito de horários
    // Procurar um agendamento na mesma exata data/hora que esteja 'scheduled' ou 'confirmed'
    const conflictingAppointment = await Appointment.findOne({
      date: appointmentDate,
      status: { $in: ['scheduled', 'confirmed'] }
    });

    if (conflictingAppointment) {
      return res.status(409).json({ success: false, error: 'Este horário já está ocupado' });
    }

    // Criação vinculada ao ID do paciente logado
    const appointment = await Appointment.create({
      patientId: req.user._id,
      date: appointmentDate,
      notes
    });

    res.status(201).json({
      success: true,
      data: appointment
    });

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getMyAppointments = async (req, res) => {
  try {
    // Busca apenas os agendamentos cujo patientId seja igual ao ID do usuário do Token
    const appointments = await Appointment.find({ patientId: req.user._id })
      .sort({ date: 1 }); // Ordena do mais recente (ou mais próximo) para o mais distante. 1 é ascendente (futuro em diante)

    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
