const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: [true, 'معرف الفعالية مطلوب'],
    index: true,
  },
  name: {
    type: String,
    required: [true, 'الاسم مطلوب'],
    trim: true,
    minlength: [2, 'الاسم يجب أن لا يقل عن حرفين'],
    maxlength: [120, 'الاسم يجب أن لا يتجاوز 120 حرفاً'],
  },
  email: {
    type: String,
    required: [true, 'البريد الإلكتروني مطلوب'],
    trim: true,
    lowercase: true,
    maxlength: [160, 'البريد الإلكتروني طويل جداً'],
  },
  phone: {
    type: String,
    required: [true, 'رقم الهاتف مطلوب'],
    trim: true,
    minlength: [7, 'رقم الهاتف غير صالح'],
    maxlength: [30, 'رقم الهاتف طويل جداً'],
  },
  code: {
    type: String,
    required: [true, 'كود التسجيل مطلوب'],
    unique: true,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Prevent duplicate registration for the same email within the same event
registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('Registration', registrationSchema);
