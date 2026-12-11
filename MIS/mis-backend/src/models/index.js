const sequelize = require('../config/db');
const User = require('./User');
const Student = require('./Student');
const Internship = require('./Internship');
const Drive = require('./Drive');
const TrainingProgram = require('./TrainingProgram');
const Message = require('./Message');

// No foreign-key relations required yet — every module reads/writes independently,
// matching how the frontend currently works. Add associations here later if needed,
// e.g. Internship.belongsTo(Student, { foreignKey: 'regNo', targetKey: 'regNo' }).

module.exports = {
  sequelize,
  User,
  Student,
  Internship,
  Drive,
  TrainingProgram,
  Message,
};