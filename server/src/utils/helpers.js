const mongoose = require('mongoose');
const Counter = require('../models/Counter');
const Notification = require('../models/Notification');

/** Generates a readable unique request number, e.g. SWC-2026-000042. */
async function nextRequestNumber() {
  const year = new Date().getFullYear();
  const counter = await Counter.findOneAndUpdate(
    { _id: `request-${year}` },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `SWC-${year}-${String(counter.seq).padStart(6, '0')}`;
}

/** Creates one notification for each user id. */
async function notify(userIds, payload) {
  const ids = (Array.isArray(userIds) ? userIds : [userIds]).filter(Boolean);
  if (!ids.length) return;
  await Notification.insertMany(ids.map((user) => ({ user, ...payload })));
}

/** Parses page/limit query params with sane bounds. */
function parsePagination(query, defaultLimit = 10) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
}

/** Wraps async route handlers so errors reach the Express error handler. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Standard paginated response shape. */
function paginated(items, total, page, limit) {
  return { items, total, page, pages: Math.max(Math.ceil(total / limit), 1), limit };
}

function assertObjectId(id, label = 'id') {
  if (!mongoose.isValidObjectId(id)) {
    const err = new Error(`Invalid ${label}.`);
    err.status = 400;
    throw err;
  }
}

module.exports = { nextRequestNumber, notify, parsePagination, asyncHandler, paginated, assertObjectId };
