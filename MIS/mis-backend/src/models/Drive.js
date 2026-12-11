const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Drive = sequelize.define('Drive', {
  company: { type: DataTypes.STRING, allowNull: false },
  driveDate: { type: DataTypes.DATEONLY, allowNull: false },
  ctc: { type: DataTypes.FLOAT },
  mode: { type: DataTypes.STRING, defaultValue: 'On-Campus' }, // On-Campus, Off-Campus, Virtual / Pool
  status: { type: DataTypes.STRING, defaultValue: 'Upcoming' }, // Upcoming, Ongoing, Completed
  eligibleBranches: { type: DataTypes.STRING }, // "CSE, ECE, EE" or "All"
  minCgpa: { type: DataTypes.FLOAT },
  notes: { type: DataTypes.TEXT },
}, {
  tableName: 'drives',
  timestamps: true,
});

module.exports = Drive;
