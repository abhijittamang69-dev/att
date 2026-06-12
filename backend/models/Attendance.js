const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  },
  date: { 
    type: Date, 
    required: true,
    index: true
  },
  checkIn: {
    time: { type: Date, default: null },
    location: { type: String, default: '' },
    method: { type: String, enum: ['self', 'manual'], default: 'self' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
  },
  checkOut: {
    time: { type: Date, default: null },
    location: { type: String, default: '' },
    method: { type: String, enum: ['self', 'manual'], default: 'self' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
  },
  status: { 
    type: String, 
    enum: ['present', 'absent', 'late', 'half-day', 'leave'], 
    default: 'present' 
  },
  notes: { type: String, default: '' },
  workHours: { type: Number, default: 0 },
  isManual: { type: Boolean, default: false }
}, {
  timestamps: true
});

attendanceSchema.index({ user: 1, date: -1 });
attendanceSchema.index({ date: -1 });

attendanceSchema.pre('save', function(next) {
  if (this.checkIn.time && this.checkOut.time) {
    const diffMs = this.checkOut.time - this.checkIn.time;
    this.workHours = Math.round((diffMs / (1000 * 60 * 60)) * 100) / 100;
    if (this.workHours < 4) {
      this.status = 'half-day';
    }
  }
  next();
});

module.exports = mongoose.model('Attendance', attendanceSchema);
