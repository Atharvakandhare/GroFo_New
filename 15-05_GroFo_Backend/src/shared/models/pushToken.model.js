import { DataTypes } from 'sequelize';
import { sequelize } from '../../config/database.js';

const PushToken = sequelize.define('PushToken', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
    onDelete: 'CASCADE',
  },
  token: {
    type: DataTypes.STRING(512),
    allowNull: false,
    // unique: true,
    comment: 'Firebase Cloud Messaging device token',
  },
  platform: {
    type: DataTypes.ENUM('web', 'android', 'ios'),
    defaultValue: 'web',
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  lastUsedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  timestamps: true,
  indexes: [
    { fields: ['userId'] },
    { fields: ['token'], unique: true },
  ],
});

export default PushToken;
