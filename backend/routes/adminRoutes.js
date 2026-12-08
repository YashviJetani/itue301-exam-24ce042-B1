const express = require('express');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { cache } = require('../utils/cache');

const router = express.Router();

const ALLOWED_ROLES = ['customer', 'agent', 'admin'];

// GET /api/v1/admin/users (Admin only)
router.get('/users', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const users = await Customer.find().sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      users,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/admin/users/:id/role (Admin only)
router.patch('/users/:id/role', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const { role } = req.body || {};
    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be customer, agent, or admin',
      });
    }

    const user = await Customer.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    user.role = role;
    await user.save();

    return res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/admin/stats (Admin only)
router.get('/stats', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const [totalUsers, totalHubs, operationalHubs, parcels] = await Promise.all([
      Customer.countDocuments(),
      Hub.countDocuments(),
      Hub.countDocuments({ isOperational: true }),
      Parcel.find().select('status charge').lean(),
    ]);

    const statusCounts = {
      booked: 0,
      'in-transit': 0,
      'out-for-delivery': 0,
      delivered: 0,
      cancelled: 0,
    };

    let totalRevenue = 0;
    for (const p of parcels) {
      if (statusCounts[p.status] !== undefined) {
        statusCounts[p.status] += 1;
      }
      if (p.status !== 'cancelled' && typeof p.charge === 'number') {
        totalRevenue += p.charge;
      }
    }

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalHubs,
        operationalHubs,
        totalParcels: parcels.length,
        totalRevenue,
        statusCounts,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/admin/agents (Admin only - create a Delivery Agent account)
router.post('/agents', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {};
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 6 characters',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const agent = await Customer.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: 'agent',
    });

    return res.status(201).json({
      success: true,
      agent: {
        _id: agent._id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        role: agent.role,
        createdAt: agent.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/admin/monitoring (Admin only - system health, cache stats, recent activity)
router.get('/monitoring', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const mem = process.memoryUsage();
    const recentParcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email')
      .lean();

    return res.status(200).json({
      success: true,
      monitoring: {
        uptimeSeconds: Math.round(process.uptime()),
        nodeVersion: process.version,
        memoryMB: {
          rss: Number((mem.rss / (1024 * 1024)).toFixed(2)),
          heapUsed: Number((mem.heapUsed / (1024 * 1024)).toFixed(2)),
          heapTotal: Number((mem.heapTotal / (1024 * 1024)).toFixed(2)),
        },
        mongoState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        cacheKeys: cache.keys(),
        cacheStats: cache.getStats(),
        recentParcels,
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
