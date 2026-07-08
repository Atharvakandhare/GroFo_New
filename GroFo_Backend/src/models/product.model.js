import { DataTypes, Op } from 'sequelize';
import { sequelize } from '../config/database.js';

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  storeId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Stores', key: 'id' },
    onDelete: 'CASCADE',
  },
  categoryId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'Categories', key: 'id' },
    onDelete: 'SET NULL',
  },
  parentId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'Products', key: 'id' },
    onDelete: 'CASCADE',
    comment: 'Self-reference to the base product for variants (e.g. 1kg variant of 500g product)',
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  images: {
    type: DataTypes.ARRAY(DataTypes.STRING),
    defaultValue: [],
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  mrp: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
  },
  unit: {
    type: DataTypes.ENUM('kg', 'g', 'litre', 'ml', 'pcs', 'dozen', 'pack', 'box'),
    defaultValue: 'pcs',
  },
  unitQuantity: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: '1',
    comment: 'e.g. 500 for 500g pack',
  },
  stock: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  lowStockThreshold: {
    type: DataTypes.INTEGER,
    defaultValue: 5,
    comment: 'Alert when stock falls at or below this value',
  },
  minOrderQty: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
  },
  maxOrderQty: {
    type: DataTypes.INTEGER,
    defaultValue: 20,
  },
  tags: {
    type: DataTypes.ARRAY(DataTypes.STRING),
    defaultValue: [],
  },
  isAvailable: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  isFeatured: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  totalRating: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  ratingCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  // ── New fields ──────────────────────────────────────────────────────────────
  sku: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Stock Keeping Unit – unique per store',
  },
  brand: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  barcode: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'EAN / UPC barcode',
  },
  variantName: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'e.g. 1L Pack, 500g',
  },
  gstPercentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    comment: 'GST % e.g. 5, 12, 18',
  },
  hsnCode: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'HSN / SAC code',
  },
  isVeg: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  isVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  verifiedBy: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'Users', key: 'id' },
  },
}, {
  timestamps: true,
  paranoid: true,
  indexes: [
    {
      unique: true,
      fields: ['storeId', 'sku'],
      name: 'products_store_sku_unique',
      where: { sku: { [Op.ne]: null } },
    },
  ],
});

export default Product;
