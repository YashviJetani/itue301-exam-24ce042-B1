const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');

const router = express.Router();

// POST /api/v1/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {};

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 6 characters',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Role is always forced to 'customer' regardless of any role sent by client
    const customer = await Customer.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: 'customer',
    });

    return res.status(201).json({
      success: true,
      message: 'Customer registered successfully',
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password, role } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    if (role !== undefined && String(role).trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Please select your role before logging in.',
      });
    }

    const customer = await Customer.findOne({
      email: String(email).toLowerCase().trim(),
    }).select('+password');

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, customer.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Never trust frontend role alone: verify against MongoDB-stored role
    if (role !== undefined && customer.role !== role) {
      return res.status(403).json({
        success: false,
        message: 'Invalid role selected. Please select your correct role.',
      });
    }

    const token = jwt.sign(
      { id: customer._id.toString(), role: customer.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      success: true,
      token,
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/auth/me (Authenticated profile)
router.get('/me', authGuard, async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.user.id).lean();
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'User account not found',
      });
    }
    return res.status(200).json({
      success: true,
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
        createdAt: customer.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/auth/profile (Update own name / phone)
router.patch('/profile', authGuard, async (req, res, next) => {
  try {
    const { name, phone } = req.body || {};
    const updates = {};
    if (typeof name === 'string' && name.trim().length > 0) {
      updates.name = name.trim();
    }
    if (typeof phone === 'string') {
      updates.phone = phone.trim();
    }

    const customer = await Customer.findByIdAndUpdate(req.user.id, updates, {
      new: true,
      runValidators: true,
    }).lean();

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'User account not found',
      });
    }

    return res.status(200).json({
      success: true,
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
        createdAt: customer.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
