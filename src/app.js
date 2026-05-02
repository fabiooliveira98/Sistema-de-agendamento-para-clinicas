const express = require('express');
const authRoutes = require('./routes/auth.routes');
const appointmentRoutes = require('./routes/appointment.routes');

const app = express();

// Middleware to parse JSON
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/appointments', appointmentRoutes);

// Base route
app.get('/', (req, res) => {
  res.json({ message: 'Bem-vindo à API da Clínica Médica' });
});

module.exports = app;
