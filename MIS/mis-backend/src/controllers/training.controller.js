const { eq, desc } = require('drizzle-orm');
const db = require('../config/drizzle');
const { trainingPrograms } = require('../schema');

// GET /api/training
exports.getAll = async (req, res) => {
  try {
    const rows = await db.select().from(trainingPrograms).orderBy(desc(trainingPrograms.createdAt));
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch training programs.' });
  }
};

// GET /api/training/:id
exports.getOne = async (req, res) => {
  try {
    const [row] = await db
      .select()
      .from(trainingPrograms)
      .where(eq(trainingPrograms.id, Number(req.params.id)))
      .limit(1);

    if (!row) return res.status(404).json({ error: 'Training program not found.' });
    res.json(row);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch training program.' });
  }
};

// POST /api/training
exports.create = async (req, res) => {
  try {
    const [row] = await db.insert(trainingPrograms).values(req.body).returning();
    res.status(201).json(row);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to create training program.' });
  }
};

// PUT /api/training/:id
exports.update = async (req, res) => {
  try {
    const [row] = await db
      .update(trainingPrograms)
      .set({ ...req.body, updatedAt: new Date() })
      .where(eq(trainingPrograms.id, Number(req.params.id)))
      .returning();

    if (!row) return res.status(404).json({ error: 'Training program not found.' });
    res.json(row);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update training program.' });
  }
};

// DELETE /api/training/:id
exports.remove = async (req, res) => {
  try {
    const [deleted] = await db
      .delete(trainingPrograms)
      .where(eq(trainingPrograms.id, Number(req.params.id)))
      .returning();

    if (!deleted) return res.status(404).json({ error: 'Training program not found.' });
    res.json({ message: 'Training program deleted successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete training program.' });
  }
};
