const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Internship = sequelize.define('Internship', {
  studentName: { type: DataTypes.STRING, allowNull: false },
  regNo: { type: DataTypes.STRING, allowNull: false },
  branch: { type: DataTypes.STRING },
  company: { type: DataTypes.STRING, allowNull: false },
  startDate: { type: DataTypes.DATEONLY },
  endDate: { type: DataTypes.DATEONLY },
  type: { type: DataTypes.STRING, defaultValue: 'Paid' }, // Paid, Unpaid
  stipend: { type: DataTypes.FLOAT, defaultValue: 0 },
  status: { type: DataTypes.STRING, defaultValue: 'Upcoming' }, // Active, Completed, Upcoming
  role: { type: DataTypes.STRING },
  mentor: { type: DataTypes.STRING },
}, {
  tableName: 'internships',
  timestamps: true,
});

module.exports = Internship;
