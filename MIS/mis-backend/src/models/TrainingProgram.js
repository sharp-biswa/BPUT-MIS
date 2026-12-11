const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const TrainingProgram = sequelize.define('TrainingProgram', {
  name: { type: DataTypes.STRING, allowNull: false },
  trainer: { type: DataTypes.STRING },
  startDate: { type: DataTypes.DATEONLY },
  endDate: { type: DataTypes.DATEONLY },
  enrolled: { type: DataTypes.INTEGER, defaultValue: 0 },
  completed: { type: DataTypes.INTEGER, defaultValue: 0 },
  eligibleBranches: { type: DataTypes.STRING, defaultValue: 'All' },
  mode: { type: DataTypes.STRING, defaultValue: 'Offline' }, // Offline, Online, Hybrid
}, {
  tableName: 'training_programs',
  timestamps: true,
});

module.exports = TrainingProgram;
