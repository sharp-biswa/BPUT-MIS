const db = require('../config/drizzle');
const { circulars } = require('../schema');
const { eq, desc } = require('drizzle-orm');

exports.getAll = async (req, res) => {
  try {
    const data = await db.select().from(circulars).orderBy(desc(circulars.date));
    res.json(data);
  } catch (error) {
    console.error('Error fetching circulars:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getActive = async (req, res) => {
  try {
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    const oneYearAgoStr = oneYearAgo.toISOString().split('T')[0];

    const data = await db
      .select()
      .from(circulars)
      .where(
        eq(circulars.status, 'Active')
      )
      .orderBy(desc(circulars.date));
      
    // Filter out rows older than 1 year
    const activeAndRecent = data.filter(c => {
       if (c.date && new Date(c.date) < oneYearAgo) return false;
       return true;
    });

    res.json(activeAndRecent);
  } catch (error) {
    console.error('Error fetching active circulars:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const result = await db.insert(circulars).values(req.body).returning();
    res.status(201).json(result[0]);
  } catch (error) {
    console.error('Error creating circular:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db
      .update(circulars)
      .set({ ...req.body, updatedAt: new Date() })
      .where(eq(circulars.id, id))
      .returning();
      
    if (result.length === 0) {
      return res.status(404).json({ error: 'Circular not found' });
    }
    res.json(result[0]);
  } catch (error) {
    console.error('Error updating circular:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    await db.delete(circulars).where(eq(circulars.id, id));
    res.json({ message: 'Circular removed' });
  } catch (error) {
    console.error('Error deleting circular:', error);
    res.status(500).json({ error: 'Server error' });
  }
};
