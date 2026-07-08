import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const Cart = sequelize.define('Cart', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    unique: true,   // one cart per customer
    references: { model: 'Users', key: 'id' },
    onDelete: 'CASCADE',
  },
  storeId: {
    type: DataTypes.UUID,
    allowNull: true,   // null = empty cart, set when first item added
    references: { model: 'Stores', key: 'id' },
    onDelete: 'SET NULL',
  },
}, {
  timestamps: true,
});

export default Cart;
