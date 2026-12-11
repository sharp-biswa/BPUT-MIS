require('dotenv').config();
const db = require('./config/drizzle');
const { sql } = require('drizzle-orm');

async function migrate() {
  try {
    console.log('Connecting to PostgreSQL with Drizzle ORM...');
    const result = await db.execute(
      sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`
    );
    const tables = result.rows.map(r => r.table_name);
    console.log('Connected to PostgreSQL successfully.');
    console.log('Available tables:', tables.join(', '));
    console.log('Drizzle ORM schema is ready.');
    process.exit(0);
  } catch (err) {
    console.error('Migration / connection check failed:', err);
    process.exit(1);
  }
}

migrate();
