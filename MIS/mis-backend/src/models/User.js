const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const User = sequelize.define('User', {
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
  password: { type: DataTypes.STRING, allowNull: false }, // stored as bcrypt hash
  role: { type: DataTypes.STRING, defaultValue: 'Placement Officer' },
}, {
  tableName: 'users',
  timestamps: true,
});

module.exports = User;
