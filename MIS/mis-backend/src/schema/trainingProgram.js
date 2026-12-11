const { pgTable, serial, varchar, date, integer, timestamp } = require('drizzle-orm/pg-core');

const trainingPrograms = pgTable('training_programs', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  trainer: varchar('trainer', { length: 255 }),
  startDate: date('startDate'),
  endDate: date('endDate'),
  enrolled: integer('enrolled').default(0),
  completed: integer('completed').default(0),
  eligibleBranches: varchar('eligibleBranches', { length: 255 }).default('All'),
  mode: varchar('mode', { length: 50 }).default('Offline'),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
});

module.exports = { trainingPrograms };
