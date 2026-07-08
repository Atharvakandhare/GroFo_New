import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const Store = sequelize.define('Store', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  ownerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Users', key: 'id' },
    onDelete: 'CASCADE',
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  slug: {
    type: DataTypes.STRING,
    unique: true,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  logo: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  bannerImage: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  address: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  city: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  state: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  pincode: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  storeCategory: {
    type: DataTypes.ENUM('GROCERY', 'PHARMA', 'BAKERY', 'DAIRY', 'MEAT', 'RESTAURANT', 'FARM', 'OTHER'),
    defaultValue: 'GROCERY',
  },
  gstin: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  openTime: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: '09:00',
  },
  closeTime: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: '21:00',
  },
  isApproved: {
    type: DataTypes.BOOLEAN,
    defaultValue: false, // auto-approve; set false if admin approval required
  },
  isActive: {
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
}, {
  timestamps: true,
  hooks: {
    beforeCreate: (store) => {
      if (!store.slug && store.name) {
        store.slug = store.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
      }
    },
  },
});

export default Store;
