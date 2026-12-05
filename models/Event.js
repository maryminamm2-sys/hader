const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'عنوان الفعالية مطلوب'],
    trim: true,
    minlength: [3, 'عنوان الفعالية يجب أن لا يقل عن 3 أحرف'],
    maxlength: [150, 'عنوان الفعالية يجب أن لا يتجاوز 150 حرفاً'],
  },
  description: {
    type: String,
    required: [true, 'وصف الفعالية مطلوب'],
    trim: true,
    minlength: [10, 'وصف الفعالية يجب أن لا يقل عن 10 أحرف'],
    maxlength: [3000, 'وصف الفعالية يجب أن لا يتجاوز 3000 حرف'],
  },
  date: {
    type: Date,
    required: [true, 'تاريخ الفعالية مطلوب'],
  },
  location: {
    type: String,
    required: [true, 'مكان الفعالية مطلوب'],
    trim: true,
    minlength: [2, 'مكان الفعالية يجب أن لا يقل عن حرفين'],
    maxlength: [200, 'مكان الفعالية يجب أن لا يتجاوز 200 حرف'],
  },
  capacity: {
    type: Number,
    required: [true, 'سعة الفعالية مطلوبة'],
    min: [1, 'سعة الفعالية يجب أن تكون 1 على الأقل'],
    max: [100000, 'سعة الفعالية كبيرة جداً'],
    validate: {
      validator: Number.isInteger,
      message: 'سعة الفعالية يجب أن تكون رقماً صحيحاً',
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

eventSchema.index({ date: 1 });

module.exports = mongoose.model('Event', eventSchema);
