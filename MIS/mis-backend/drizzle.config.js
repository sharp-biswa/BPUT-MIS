require('dotenv').config();
const { defineConfig } = require('drizzle-kit');

const user = process.env.DB_USER || 'postgres';
const pass = encodeURIComponent(process.env.DB_PASSWORD || '');
const host = process.env.DB_HOST || 'localhost';
const port = process.env.DB_PORT || 5432;
const dbName = process.env.DB_NAME || 'mis_db';

module.exports = defineConfig({
  schema: './src/schema/index.js',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: `postgresql://${user}:${pass}@${host}:${port}/${dbName}?sslmode=disable`,
  },
});
