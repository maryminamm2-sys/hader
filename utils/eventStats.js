const Registration = require('../models/Registration');

/**
 * Attaches registeredCount and remainingSpots to an array of plain event objects.
 */
async function attachEventStats(events) {
  if (!events.length) return [];

  const eventIds = events.map((event) => event._id);
  const counts = await Registration.aggregate([
    { $match: { eventId: { $in: eventIds } } },
    { $group: { _id: '$eventId', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(counts.map((item) => [String(item._id), item.count]));
  const now = new Date();

  return events.map((event) => {
    const registeredCount = countMap.get(String(event._id)) || 0;
    const remainingSpots = Math.max(0, event.capacity - registeredCount);
    const isExpired = new Date(event.date) <= now;

    return {
      ...event,
      registeredCount,
      remainingSpots,
      isExpired,
    };
  });
}

module.exports = { attachEventStats };
