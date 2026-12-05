const crypto = require('crypto');
const express = require('express');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { isValidObjectId, validateRegistrationInput } = require('../middleware/validate');
const { attachEventStats } = require('../utils/eventStats');

const router = express.Router();

function generateRegistrationCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `HDR-${suffix}`;
}

// GET /api/events - List upcoming events with remaining spots
router.get('/', async (req, res, next) => {
  try {
    const now = new Date();
    const events = await Event.find({ date: { $gte: now } })
      .sort({ date: 1 })
      .lean();

    const enrichedEvents = await attachEventStats(events);
    return res.json({ events: enrichedEvents });
  } catch (error) {
    return next(error);
  }
});

// GET /api/events/:id - Get full details for a single event
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'معرف الفعالية غير صالح.' });
    }

    const event = await Event.findById(id).lean();
    if (!event) {
      return res.status(404).json({ error: 'الفعالية غير موجودة.' });
    }

    const [enriched] = await attachEventStats([event]);
    return res.json({ event: enriched });
  } catch (error) {
    return next(error);
  }
});

// POST /api/events/:id/register - Register attendee with server-side business rules
router.post('/:id/register', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'معرف الفعالية غير صالح.' });
    }

    const validation = validateRegistrationInput(req.body);
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }
    const { name, email, phone } = validation.data;

    const event = await Event.findById(id).lean();
    if (!event) {
      return res.status(404).json({ error: 'الفعالية غير موجودة.' });
    }

    // Business Rule 3: Prevent registration for past events
    if (new Date(event.date) <= new Date()) {
      return res.status(400).json({ error: 'عذراً، انتهى موعد هذه الفعالية ولا يمكن التسجيل فيها.' });
    }

    // Business Rule 2: Prevent duplicate email registration in the same event
    const existingRegistration = await Registration.exists({ eventId: event._id, email });
    if (existingRegistration) {
      return res.status(409).json({ error: 'هذا البريد الإلكتروني مسجل مسبقاً في هذه الفعالية.' });
    }

    // Business Rule 1: Prevent registration if capacity is full
    const currentCount = await Registration.countDocuments({ eventId: event._id });
    if (currentCount >= event.capacity) {
      return res.status(400).json({ error: 'عذراً، اكتملت السعة الاستيعابية لهذه الفعالية.' });
    }

    let createdRegistration = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        createdRegistration = await Registration.create({
          eventId: event._id,
          name,
          email,
          phone,
          code: generateRegistrationCode(),
        });
        break;
      } catch (err) {
        if (err && err.code === 11000) {
          if (err.keyPattern && err.keyPattern.email) {
            return res.status(409).json({ error: 'هذا البريد الإلكتروني مسجل مسبقاً في هذه الفعالية.' });
          }
          // Code collision; retry with a new random code
          continue;
        }
        throw err;
      }
    }

    if (!createdRegistration) {
      return res.status(500).json({ error: 'تعذر إنشاء كود تسجيل فريد. يرجى المحاولة مرة أخرى.' });
    }

    // Guard against concurrent registrations exceeding capacity
    const updatedCount = await Registration.countDocuments({ eventId: event._id });
    if (updatedCount > event.capacity) {
      await Registration.deleteOne({ _id: createdRegistration._id });
      return res.status(400).json({ error: 'عذراً، اكتملت السعة الاستيعابية لهذه الفعالية.' });
    }

    return res.status(201).json({
      message: 'تم تسجيلك في الفعالية بنجاح.',
      registration: {
        id: createdRegistration._id,
        code: createdRegistration.code,
        name: createdRegistration.name,
        email: createdRegistration.email,
        phone: createdRegistration.phone,
        createdAt: createdRegistration.createdAt,
        event: {
          id: event._id,
          title: event.title,
          date: event.date,
          location: event.location,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
