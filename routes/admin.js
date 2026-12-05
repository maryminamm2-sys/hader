const express = require('express');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const {
  verifyAdminPassword,
  createSessionToken,
  setAuthCookie,
  clearAuthCookie,
  requireAdmin,
} = require('../middleware/auth');
const { isValidObjectId, validateEventInput } = require('../middleware/validate');
const { attachEventStats } = require('../utils/eventStats');

const router = express.Router();

// POST /api/admin/login
router.post('/login', (req, res) => {
  if (!process.env.ADMIN_PASSWORD) {
    return res.status(500).json({ error: 'إعدادات كلمة مرور المشرف غير مهيأة على الخادم.' });
  }

  const password = req.body && typeof req.body.password === 'string' ? req.body.password : '';
  if (!password) {
    return res.status(400).json({ error: 'يرجى إدخال كلمة المرور.' });
  }

  if (!verifyAdminPassword(password)) {
    return res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
  }

  try {
    const token = createSessionToken();
    setAuthCookie(req, res, token);
    return res.json({ message: 'تم تسجيل الدخول بنجاح.' });
  } catch {
    return res.status(500).json({ error: 'إعدادات جلسة المشرف غير مهيأة بشكل صحيح.' });
  }
});

// POST /api/admin/logout
router.post('/logout', (req, res) => {
  clearAuthCookie(req, res);
  return res.json({ message: 'تم تسجيل الخروج بنجاح.' });
});

// All routes below require authenticated admin session
router.use(requireAdmin);

// GET /api/admin/me
router.get('/me', (req, res) => {
  return res.json({ authenticated: true });
});

// GET /api/admin/events - List all events (upcoming and past) with stats
router.get('/events', async (req, res, next) => {
  try {
    const events = await Event.find().sort({ date: -1, createdAt: -1 }).lean();
    const enrichedEvents = await attachEventStats(events);
    return res.json({ events: enrichedEvents });
  } catch (error) {
    return next(error);
  }
});

// POST /api/admin/events - Create a new event
router.post('/events', async (req, res, next) => {
  try {
    const validation = validateEventInput(req.body);
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    const event = await Event.create(validation.data);
    const [enriched] = await attachEventStats([event.toObject()]);
    return res.status(201).json({
      message: 'تمت إضافة الفعالية بنجاح.',
      event: enriched,
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /api/admin/events/:id - Update an existing event
router.put('/events/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'معرف الفعالية غير صالح.' });
    }

    const validation = validateEventInput(req.body);
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    const existingEvent = await Event.findById(id);
    if (!existingEvent) {
      return res.status(404).json({ error: 'الفعالية غير موجودة.' });
    }

    const currentRegistrations = await Registration.countDocuments({ eventId: existingEvent._id });
    if (validation.data.capacity < currentRegistrations) {
      return res.status(400).json({
        error: `لا يمكن تقليل السعة لأقل من عدد المسجلين الحاليين (${currentRegistrations}).`,
      });
    }

    existingEvent.title = validation.data.title;
    existingEvent.description = validation.data.description;
    existingEvent.date = validation.data.date;
    existingEvent.location = validation.data.location;
    existingEvent.capacity = validation.data.capacity;
    await existingEvent.save();

    const [enriched] = await attachEventStats([existingEvent.toObject()]);
    return res.json({
      message: 'تم تحديث بيانات الفعالية بنجاح.',
      event: enriched,
    });
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/admin/events/:id - Delete an event and its registrations
router.delete('/events/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'معرف الفعالية غير صالح.' });
    }

    const deletedEvent = await Event.findByIdAndDelete(id);
    if (!deletedEvent) {
      return res.status(404).json({ error: 'الفعالية غير موجودة.' });
    }

    await Registration.deleteMany({ eventId: deletedEvent._id });
    return res.json({ message: 'تم حذف الفعالية وجميع التسجيلات المرتبطة بها.' });
  } catch (error) {
    return next(error);
  }
});

// GET /api/admin/events/:id/registrations - List registrations for a specific event
router.get('/events/:id/registrations', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'معرف الفعالية غير صالح.' });
    }

    const event = await Event.findById(id).lean();
    if (!event) {
      return res.status(404).json({ error: 'الفعالية غير موجودة.' });
    }

    const registrations = await Registration.find({ eventId: event._id })
      .sort({ createdAt: -1 })
      .lean();

    const [enrichedEvent] = await attachEventStats([event]);
    return res.json({
      event: enrichedEvent,
      registrations,
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
