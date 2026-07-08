import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const OrderItem = sequelize.define('OrderItem', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  orderId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Orders', key: 'id' },
    onDelete: 'CASCADE',
  },
  productId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'Products', key: 'id' },
    onDelete: 'SET NULL',
  },
  variantId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'ProductVariants', key: 'id' },
    onDelete: 'SET NULL',
    comment: 'Set when a specific product variant was ordered',
  },
  variantName: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Snapshot of variant name at order time (e.g. "500ml", "1kg")',
  },
  productName: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Snapshot of product name at order time',
  },
  productImage: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Snapshot of product image at order time',
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1 },
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment: 'Unit price at order time',
  },
  total: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment: 'quantity * price',
  },
}, {
  timestamps: true,
});

export default OrderItem;
