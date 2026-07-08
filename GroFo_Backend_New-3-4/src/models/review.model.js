import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const Review = sequelize.define('Review', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Users', key: 'id' },
    onDelete: 'CASCADE',
  },
  productId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'Products', key: 'id' },
    onDelete: 'CASCADE',
  },
  storeId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'Stores', key: 'id' },
    onDelete: 'CASCADE',
  },
  orderId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'Orders', key: 'id' },
    onDelete: 'SET NULL',
  },
  rating: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1, max: 5 },
  },
  comment: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  images: {
    type: DataTypes.ARRAY(DataTypes.STRING),
    defaultValue: [],
  },
}, {
  timestamps: true,
});

export default Review;
