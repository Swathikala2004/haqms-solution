const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/appointments
router.get('/', authenticate, async (req, res) => {
  try {
    const { doctorId, status } = req.query;

    const where = {};
    if (doctorId) where.doctorId = doctorId;
    if (status) where.status = status;

    const appointments = await prisma.appointment.findMany({
      where,
      orderBy: { appointmentDate: 'asc' },
      include: {
        patient: {
          select: {
            id: true,
            name: true,
            phoneNumber: true,
            age: true,
            medicalHistory: true,
          },
        },
        doctor: {
          select: {
            id: true,
            name: true,
            specialization: true,
          },
        },
      },
    });

    res.json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    console.error('Appointment list error:', error.message);
    res.status(500).json({ error: 'Failed to retrieve appointments' });
  }
});

// POST /api/appointments
router.post('/', authenticate, async (req, res) => {
  try {
    const { patientId, doctorId, appointmentDate, reason } = req.body;

    if (!patientId || !doctorId || !appointmentDate) {
      return res.status(400).json({
        error: 'Patient, Doctor, and Appointment Date are required.',
      });
    }

    const appDate = new Date(appointmentDate);

    if (Number.isNaN(appDate.getTime())) {
      return res.status(400).json({ error: 'Invalid appointment date' });
    }

    const slotStart = new Date(appDate);
    slotStart.setSeconds(0, 0);

    const slotEnd = new Date(slotStart);
    slotEnd.setMinutes(slotEnd.getMinutes() + 1);

    const appointment = await prisma.$transaction(async (tx) => {
      const existingBooking = await tx.appointment.findFirst({
        where: {
          doctorId,
          appointmentDate: {
            gte: slotStart,
            lt: slotEnd,
          },
          status: {
            not: 'CANCELLED',
          },
        },
      });

      if (existingBooking) {
        const error = new Error('Doctor already has an appointment in this time slot');
        error.statusCode = 409;
        throw error;
      }

      return tx.appointment.create({
        data: {
          patientId,
          doctorId,
          appointmentDate: slotStart,
          reason: reason || '',
          status: 'PENDING',
        },
      });
    });

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      appointment,
    });
  } catch (error) {
    console.error('Appointment booking error:', error.message);
    res.status(error.statusCode || 500).json({
      error: error.statusCode ? error.message : 'Failed to book appointment',
    });
  }
});

// PATCH /api/appointments/:id
router.patch('/:id', authenticate, async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'Valid status is required' });
    }

    const updated = await prisma.appointment.update({
      where: { id: req.params.id },
      data: { status },
    });

    res.json({
      success: true,
      appointment: updated,
    });
  } catch (error) {
    console.error('Appointment update error:', error.message);
    res.status(500).json({ error: 'Failed to update appointment' });
  }
});

module.exports = router;