import { DataTypes } from 'sequelize';
import { sequelize } from '../../../config/database.js';

const Store = sequelize.define('Store', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  ownerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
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
  // ── Delivery ────────────────────────────────────────────────────────────────
  deliveryMethods: {
    type: DataTypes.ARRAY(DataTypes.STRING),
    defaultValue: ['HOME_DELIVERY'],
  },
  deliveryRadius: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 5,
  },
  minOrderForFreeDelivery: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 500,
  },
  // ── Geo ─────────────────────────────────────────────────────────────────────
  latitude: {
    type: DataTypes.DECIMAL(10, 7),
    allowNull: true,
  },
  longitude: {
    type: DataTypes.DECIMAL(10, 7),
    allowNull: true,
  },

  // ── Real-time availability ───────────────────────────────────────────────────
  isTemporarilyClosed: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Owner can shut down instantly at any time (overrides schedule)',
  },
  temporaryCloseNote: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Reason shown to customers when temporarily closed (e.g. "Back in 30 min")',
  },
  earlyCloseTime: {
    type: DataTypes.STRING(5),
    allowNull: true,
    comment: 'HH:MM – ad-hoc early close for today. Overrides the scheduled close time.',
  },
  closingSoonMinutes: {
    type: DataTypes.INTEGER,
    defaultValue: 30,
    comment: 'Minutes before effective close time to start showing "Closing Soon" banner',
  },

  // -- Loyalty & Promotions -----------------------------------------
  boostScore: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Listing rank boost. Higher = shown earlier. Set by OwnerBoostPlan service.',
  },
  isFeatured: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Whether a Featured/Sponsored badge is shown in listings',
  },
  featuredBadgeType: {
    type: DataTypes.ENUM('NONE', 'FEATURED', 'TOP_PICK', 'SPONSORED'),
    defaultValue: 'NONE',
  },
},
  {
    tableName: 'stores',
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
