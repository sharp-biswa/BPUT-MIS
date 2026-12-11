const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Student = sequelize.define('Student', {
  name: { type: DataTypes.STRING, allowNull: false },
  regNo: { type: DataTypes.STRING, allowNull: false, unique: true },
  branch: { type: DataTypes.STRING, allowNull: false }, // CSE, ECE, EE, ME, CE
  degree: { type: DataTypes.STRING, defaultValue: 'BTech' }, // BTech, MTech
  batch: { type: DataTypes.INTEGER },
  dob: { type: DataTypes.STRING }, // stored as DD/MM/YYYY string, same as the form
  mobile: { type: DataTypes.STRING },
  email: { type: DataTypes.STRING },

  tenthPercent: { type: DataTypes.FLOAT },
  twelfthPercent: { type: DataTypes.FLOAT },
  diplomaPercent: { type: DataTypes.FLOAT },
  cgpa: { type: DataTypes.FLOAT },
  yearGap: { type: DataTypes.INTEGER, defaultValue: 0 },
  backlogs: { type: DataTypes.INTEGER, defaultValue: 0 },

  status: { type: DataTypes.STRING, defaultValue: 'Eligible' }, // Eligible, Placed, In Training, Not Eligible
  skills: { type: DataTypes.TEXT }, // comma-separated, same as form
  trainingAttended: { type: DataTypes.TEXT },

  // Placement / offer details (only relevant when status = Placed)
  selectedCompany: { type: DataTypes.STRING },
  offeredCTC: { type: DataTypes.FLOAT },
  jobRole: { type: DataTypes.STRING },
  offerDate: { type: DataTypes.DATEONLY },
  companiesApplied: { type: DataTypes.TEXT },
}, {
  tableName: 'students',
  timestamps: true,
});

module.exports = Student;
