const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorizeAdminOnly } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/patients
router.get('/', authenticate, async (req, res) => {
  try {
    const { search, gender } = req.query;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const skip = (page - 1) * limit;

    const where = {};

    if (search) {
      where.OR = [
        {
          name: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          phoneNumber: {
            contains: search,
          },
        },
        {
          email: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];
    }

    if (gender && gender !== 'All') {
      where.gender = {
        equals: gender,
        mode: 'insensitive',
      };
    }

    const [patients, totalPatients] = await Promise.all([
      prisma.patient.findMany({
        where,
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),

      prisma.patient.count({
        where,
      }),
    ]);

    res.json({
      success: true,
      patients,
      pagination: {
        page,
        limit,
        totalPatients,
        totalPages: Math.ceil(totalPatients / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch patients',
      details: error.message,
    });
  }
});

// GET /api/patients/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const patient = await prisma.patient.findUnique({
      where: {
        id: req.params.id,
      },
      include: {
        appointments: true,
      },
    });

    if (!patient) {
      return res.status(404).json({
        error: 'Patient not found',
      });
    }

    res.json(patient);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

// POST /api/patients
router.post('/', authenticate, async (req, res) => {
  try {
    const {
      name,
      email,
      phoneNumber,
      age,
      gender,
      medicalHistory,
    } = req.body;

    if (!name || !phoneNumber || !age || !gender) {
      return res.status(400).json({
        error:
          'Name, phoneNumber, age, and gender are required.',
      });
    }

    const patient = await prisma.patient.create({
      data: {
        name,
        email: email || null,
        phoneNumber,
        age: parseInt(age),
        gender,
        medicalHistory: medicalHistory || null,
      },
    });

    res.status(201).json(patient);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to register patient',
      details: error.message,
    });
  }
});

// DELETE /api/patients/:id
router.delete(
  '/:id',
  authenticate,
  authorizeAdminOnly,
  async (req, res) => {
    try {
      const { id } = req.params;

      const patient = await prisma.patient.findUnique({
        where: { id },
      });

      if (!patient) {
        return res.status(404).json({
          error: 'Patient not found',
        });
      }

      await prisma.patient.delete({
        where: { id },
      });

      res.json({
        message: `Successfully deleted patient ${patient.name}`,
      });
    } catch (error) {
      res.status(500).json({
        error: 'Failed to delete patient',
        details: error.message,
      });
    }
  }
);

module.exports = router;