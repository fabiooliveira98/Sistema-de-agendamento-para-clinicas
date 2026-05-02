const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: [true, 'Por favor, informe a data e hora do agendamento']
  },
  status: {
    type: String,
    enum: ['scheduled', 'confirmed', 'canceled', 'completed'],
    default: 'scheduled'
  },
  notes: {
    type: String,
    maxlength: [500, 'As observações não podem ter mais de 500 caracteres']
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Appointment', appointmentSchema);
