const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const { auth, authorize } = require('../middleware/auth');

const getDayBounds = (date) => {
  const d = new Date(date);
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0);
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  return { start, end };
};

const isLate = (checkInTime) => {
  const hour = checkInTime.getHours();
  const minute = checkInTime.getMinutes();
  return hour > 9 || (hour === 9 && minute > 0);
};

router.post('/check-in', auth, authorize('employee'), async (req, res) => {
  try {
    const { location } = req.body;
    const now = new Date();
    const { start, end } = getDayBounds(now);

    let attendance = await Attendance.findOne({
      user: req.user._id,
      date: { $gte: start, $lte: end }
    });

    if (attendance && attendance.checkIn.time) {
      return res.status(400).json({ 
        success: false, 
        message: 'You have already checked in today',
        attendance: {
          checkIn: attendance.checkIn,
          checkOut: attendance.checkOut
        }
      });
    }

    if (!attendance) {
      attendance = new Attendance({
        user: req.user._id,
        date: now,
        checkIn: {
          time: now,
          location: location || 'Web App',
          method: 'self',
          createdBy: req.user._id
        }
      });
    } else {
      attendance.checkIn = {
        time: now,
        location: location || 'Web App',
        method: 'self',
        createdBy: req.user._id
      };
    }

    attendance.status = isLate(now) ? 'late' : 'present';

    await attendance.save();

    res.json({
      success: true,
      message: 'Checked in successfully',
      attendance: {
        id: attendance._id,
        checkIn: attendance.checkIn,
        status: attendance.status,
        date: attendance.date
      }
    });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ success: false, message: 'Server error during check-in' });
  }
});

router.post('/check-out', auth, authorize('employee'), async (req, res) => {
  try {
    const { location } = req.body;
    const now = new Date();
    const { start, end } = getDayBounds(now);

    const attendance = await Attendance.findOne({
      user: req.user._id,
      date: { $gte: start, $lte: end }
    });

    if (!attendance || !attendance.checkIn.time) {
      return res.status(400).json({ 
        success: false, 
        message: 'No check-in found for today. Please check in first.' 
      });
    }

    if (attendance.checkOut.time) {
      return res.status(400).json({ 
        success: false, 
        message: 'You have already checked out today',
        checkOut: attendance.checkOut
      });
    }

    attendance.checkOut = {
      time: now,
      location: location || 'Web App',
      method: 'self',
      createdBy: req.user._id
    };

    await attendance.save();

    res.json({
      success: true,
      message: 'Checked out successfully',
      attendance: {
        id: attendance._id,
        checkIn: attendance.checkIn,
        checkOut: attendance.checkOut,
        workHours: attendance.workHours,
        status: attendance.status
      }
    });
  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({ success: false, message: 'Server error during check-out' });
  }
});

router.post('/manual', auth, authorize('administrator', 'coordinator'), [
  body('userId').isMongoId().withMessage('Valid user ID required'),
  body('date').isISO8601().withMessage('Valid date required'),
  body('type').isIn(['check-in', 'check-out', 'both']).withMessage('Valid type required'),
  body('checkInTime').optional().isISO8601(),
  body('checkOutTime').optional().isISO8601(),
  body('status').optional().isIn(['present', 'absent', 'late', 'half-day', 'leave'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { userId, date, type, checkInTime, checkOutTime, status, notes } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (req.user.role === 'coordinator' && user.role !== 'employee') {
      return res.status(403).json({ 
        success: false, 
        message: 'Coordinators can only manage employee attendance' 
      });
    }

    const dateObj = new Date(date);
    const { start, end } = getDayBounds(dateObj);

    let attendance = await Attendance.findOne({
      user: userId,
      date: { $gte: start, $lte: end }
    });

    if (!attendance) {
      attendance = new Attendance({
        user: userId,
        date: dateObj,
        notes: notes || '',
        isManual: true
      });
    }

    if (type === 'check-in' || type === 'both') {
      if (!checkInTime) {
        return res.status(400).json({ success: false, message: 'Check-in time required' });
      }
      attendance.checkIn = {
        time: new Date(checkInTime),
        method: 'manual',
        createdBy: req.user._id
      };
      attendance.isManual = true;
    }

    if (type === 'check-out' || type === 'both') {
      if (!checkOutTime) {
        return res.status(400).json({ success: false, message: 'Check-out time required' });
      }
      attendance.checkOut = {
        time: new Date(checkOutTime),
        method: 'manual',
        createdBy: req.user._id
      };
      attendance.isManual = true;
    }

    if (status) attendance.status = status;
    if (notes) attendance.notes = notes;

    await attendance.save();

    res.json({
      success: true,
      message: 'Manual attendance recorded successfully',
      attendance: {
        id: attendance._id,
        user: { id: user._id, name: user.name, email: user.email },
        date: attendance.date,
        checkIn: attendance.checkIn,
        checkOut: attendance.checkOut,
        status: attendance.status,
        workHours: attendance.workHours,
        isManual: attendance.isManual
      }
    });
  } catch (error) {
    console.error('Manual attendance error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const { userId, startDate, endDate, status, page = 1, limit = 50 } = req.query;

    let query = {};
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 50;

    if (req.user.role === 'employee') {
      query.user = req.user._id;
    } else if (userId) {
      query.user = userId;

      if (req.user.role === 'coordinator') {
        const targetUser = await User.findById(userId);
        if (targetUser && targetUser.role !== 'employee') {
          return res.status(403).json({ 
            success: false, 
            message: 'Can only view employee attendance' 
          });
        }
      }
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    if (status) query.status = status;

    const [attendance, total] = await Promise.all([
      Attendance.find(query)
        .populate('user', 'name email department role')
        .populate('checkIn.createdBy', 'name')
        .populate('checkOut.createdBy', 'name')
        .sort({ date: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Attendance.countDocuments(query)
    ]);

    res.json({
      success: true,
      count: attendance.length,
      total,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        hasMore: pageNum * limitNum < total
      },
      attendance
    });
  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/today', auth, async (req, res) => {
  try {
    const today = new Date();
    const { start, end } = getDayBounds(today);

    const query = req.user.role === 'employee' 
      ? { user: req.user._id, date: { $gte: start, $lte: end } }
      : { date: { $gte: start, $lte: end } };

    const attendance = await Attendance.find(query)
      .populate('user', 'name email department role')
      .sort({ 'checkIn.time': -1 });

    res.json({ success: true, count: attendance.length, attendance });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/summary', auth, authorize('administrator', 'coordinator'), async (req, res) => {
  try {
    const { startDate, endDate, userId } = req.query;

    let matchStage = {};

    if (startDate || endDate) {
      matchStage.date = {};
      if (startDate) matchStage.date.$gte = new Date(startDate);
      if (endDate) matchStage.date.$lte = new Date(endDate);
    }

    if (userId) {
      matchStage.user = new mongoose.Types.ObjectId(userId);
    }

    const summary = await Attendance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalHours: { $sum: '$workHours' }
        }
      }
    ]);

    const totalDays = await Attendance.countDocuments(matchStage);
    const presentDays = summary.find(s => s._id === 'present')?.count || 0;
    const lateDays = summary.find(s => s._id === 'late')?.count || 0;
    const absentDays = summary.find(s => s._id === 'absent')?.count || 0;
    const halfDays = summary.find(s => s._id === 'half-day')?.count || 0;
    const leaves = summary.find(s => s._id === 'leave')?.count || 0;
    const totalWorkHours = summary.reduce((acc, curr) => acc + (curr.totalHours || 0), 0);

    res.json({
      success: true,
      summary: {
        totalDays,
        presentDays,
        lateDays,
        absentDays,
        halfDays,
        leaves,
        totalWorkHours: Math.round(totalWorkHours * 100) / 100,
        attendanceRate: totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.put('/:id', auth, authorize('administrator', 'coordinator'), [
  body('checkInTime').optional().isISO8601(),
  body('checkOutTime').optional().isISO8601(),
  body('status').optional().isIn(['present', 'absent', 'late', 'half-day', 'leave']),
  body('notes').optional().trim()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { checkInTime, checkOutTime, status, notes } = req.body;

    const attendance = await Attendance.findById(req.params.id).populate('user');
    if (!attendance) {
      return res.status(404).json({ success: false, message: 'Attendance record not found' });
    }

    if (req.user.role === 'coordinator' && attendance.user.role !== 'employee') {
      return res.status(403).json({ 
        success: false, 
        message: 'Can only edit employee attendance' 
      });
    }

    if (checkInTime) {
      attendance.checkIn.time = new Date(checkInTime);
      attendance.checkIn.method = 'manual';
      attendance.checkIn.createdBy = req.user._id;
      attendance.isManual = true;
    }

    if (checkOutTime) {
      attendance.checkOut.time = new Date(checkOutTime);
      attendance.checkOut.method = 'manual';
      attendance.checkOut.createdBy = req.user._id;
      attendance.isManual = true;
    }

    if (status) attendance.status = status;
    if (notes !== undefined) attendance.notes = notes;

    await attendance.save();

    res.json({ 
      success: true, 
      message: 'Attendance updated', 
      attendance 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.delete('/:id', auth, authorize('administrator'), async (req, res) => {
  try {
    const attendance = await Attendance.findById(req.params.id);
    if (!attendance) {
      return res.status(404).json({ success: false, message: 'Attendance record not found' });
    }

    await Attendance.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Attendance record deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
