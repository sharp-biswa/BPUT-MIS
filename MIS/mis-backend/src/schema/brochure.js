const { pgTable, serial, varchar, text, bigint, boolean, timestamp, integer } = require('drizzle-orm/pg-core');
const { users } = require('./user');

const brochures = pgTable('brochures', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull().default('CUPGS, BPUT, Odisha - Institutional Placement Brochure'),
  fileName: varchar('file_name', { length: 255 }).notNull(),
  filePath: text('file_path').notNull(),
  fileSize: bigint('file_size', { mode: 'number' }).notNull(),
  academicYear: varchar('academic_year', { length: 50 }).default('2026-2027'),
  description: text('description').default('Official institutional placement brochure for CUPGS BPUT Rourkela.'),
  isActive: boolean('is_active').default(true),
  uploadedBy: integer('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

module.exports = { brochures };
