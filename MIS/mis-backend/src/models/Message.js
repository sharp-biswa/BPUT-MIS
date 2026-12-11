const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Message = sequelize.define('Message', {
  channel: { type: DataTypes.STRING, allowNull: false }, // 'email' or 'whatsapp'
  subject: { type: DataTypes.STRING },
  body: { type: DataTypes.TEXT, allowNull: false },
  recipientCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  successCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  failCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  status: { type: DataTypes.STRING, defaultValue: 'Sent' }, // Sent, Partial, Failed
}, {
  tableName: 'messages',
  timestamps: true,
});

module.exports = Message;
