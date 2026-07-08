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
    type: DataTypes.DECIMAL(10, 3),
    defaultValue: 0,
    comment: 'Stock level in the unit defined by stockUnit (supports weight/volume)',
  },
  stockUnit: {
    type: DataTypes.ENUM('pieces', 'kg', 'g', 'litre', 'ml'),
    defaultValue: 'pieces',
    comment: 'Unit of measurement for stock tracking',
  },
  lowStockThreshold: {
    type: DataTypes.DECIMAL(10, 3),
    defaultValue: 5,
    comment: 'Alert when stock falls at or below this value (same unit as stockUnit)',
  },
  minOrderQty: {
    type: DataTypes.DECIMAL(10, 3),
    defaultValue: 1,
    comment: 'Minimum order quantity per cart item',
  },
  maxOrderQty: {
    type: DataTypes.DECIMAL(10, 3),
    defaultValue: 20,
    comment: 'Maximum order quantity per cart item',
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
  parentId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'Products', key: 'id' },
    onDelete: 'SET NULL',
  },
}, {
  timestamps: true,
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
