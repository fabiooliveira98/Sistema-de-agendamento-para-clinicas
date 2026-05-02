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

exports.getAllAppointments = async (req, res) => {
  try {
    const { date, status } = req.query;

    let query = {};

    if (date) {
      const searchDate = new Date(date);
      const nextDay = new Date(searchDate);
      nextDay.setDate(nextDay.getDate() + 1);
      
      query.date = {
        $gte: searchDate,
        $lt: nextDay
      };
    }

    if (status) {
      query.status = status;
    }

    const appointments = await Appointment.find(query)
      .populate('patientId', 'name email phone')
      .sort({ date: 1 });

    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    const allowedStatuses = ['scheduled', 'confirmed', 'canceled', 'completed'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ 
        success: false, 
        error: `Status inválido. Os status permitidos são: ${allowedStatuses.join(', ')}` 
      });
    }

    const appointment = await Appointment.findByIdAndUpdate(
      id,
      { status },
      { returnDocument: 'after', runValidators: true }
    );

    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Agendamento não encontrado' });
    }

    res.status(200).json({
      success: true,
      data: appointment
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
