const express = require('express');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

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

module.exports = router;
