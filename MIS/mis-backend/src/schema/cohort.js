const { pgTable, serial, integer, varchar, text, date, doublePrecision, timestamp } = require('drizzle-orm/pg-core');

const cohorts = pgTable('cohorts', {
  id: serial('id').primaryKey(),
  batchYear: integer('batchYear').notNull().unique(), // e.g., 2026, 2027, 2028
  cohortName: varchar('cohortName', { length: 255 }).notNull(),
  status: varchar('status', { length: 50 }).notNull().default('Upcoming'), // 'Active', 'Completed', 'Upcoming'
  placementStatus: varchar('placementStatus', { length: 100 }).notNull().default('Pre-Placement Registration'), // 'In Progress', 'Concluded', 'Pre-Placement Registration'
  startDate: date('startDate'),
  endDate: date('endDate'),
  totalRegistered: integer('totalRegistered').default(0),
  totalPlaced: integer('totalPlaced').default(0),
  placementRate: doublePrecision('placementRate').default(0),
  highestCtc: doublePrecision('highestCtc').default(0),
  averageCtc: doublePrecision('averageCtc').default(0),
  remarks: text('remarks'),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});

module.exports = { cohorts };
