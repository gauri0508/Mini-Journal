// routes/entries.js
const express = require('express');
const { body, validationResult, query, param } = require('express-validator');
const Entry = require('../models/Entry');

const router = express.Router();

/**
 * GET /entries
 * options:
 *  - ?page=1&limit=20  (pagination)
 *  - ?date=YYYY-MM-DD  (filter by date)
 */
router.get('/',
  // optional validation
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 200 }),
  query('date').optional().isISO8601(),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const page = Math.max(1, parseInt(req.query.page || '1'));
      const limit = Math.min(parseInt(req.query.limit || '50'), 200);
      const skip = (page - 1) * limit;

      const filter = {};
      if (req.query.date) {
        const d = new Date(req.query.date);
        d.setUTCHours(0,0,0,0);
        filter.date = d;
      }

      const docs = await Entry.find(filter)
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      const out = docs.map(d => ({ id: d._id, date: d.date, content: d.content, createdAt: d.createdAt }));
      res.json(out);
    } catch (err) { next(err); }
  });

/**
 * POST /entries
 * Body: { date: "YYYY-MM-DD", content: "..." }
 */
router.post('/',
  body('date').isISO8601(),
  body('content').isString().notEmpty(),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { date, content } = req.body;
      const entry = new Entry({ date, content });
      await entry.save();

      res.status(201).json({ id: entry._id, date: entry.date, content: entry.content });
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ message: 'Entry for this date already exists' });
      next(err);
    }
  });

/**
 * GET /entries/:id
 */
router.get('/:id',
  param('id').isMongoId(),
  async (req, res, next) => {
    try {
      const entry = await Entry.findById(req.params.id).lean();
      if (!entry) return res.status(404).json({ message: 'Not found' });
      res.json({ id: entry._id, date: entry.date, content: entry.content });
    } catch (err) { next(err); }
  });

/**
 * PATCH /entries/:id
 * Body: { date?: "YYYY-MM-DD", content?: "..." }
 */
router.patch('/:id',
  param('id').isMongoId(),
  body('date').optional().isISO8601(),
  body('content').optional().isString(),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const entry = await Entry.findById(req.params.id);
      if (!entry) return res.status(404).json({ message: 'Not found' });

      if (req.body.date !== undefined) entry.date = req.body.date;
      if (req.body.content !== undefined) entry.content = req.body.content;

      await entry.save();
      res.json({ id: entry._id, date: entry.date, content: entry.content });
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ message: 'Entry for this date already exists' });
      next(err);
    }
  });

/**
 * DELETE /entries/:id
 */
router.delete('/:id',
  param('id').isMongoId(),
  async (req, res, next) => {
    try {
      const entry = await Entry.findById(req.params.id);
      if (!entry) return res.status(404).json({ message: 'Not found' });
      await entry.deleteOne();
      res.json({ message: 'Deleted' });
    } catch (err) { next(err); }
  });

module.exports = router;
