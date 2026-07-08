import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

const Restaurant = sequelize.define(
  "Restaurant",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    ownerId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "URL-friendly unique identifier e.g. pizza-express-delhi",
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    phoneNumber: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    coverImageUrl: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    // Address fields
    addressLine1: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    addressLine2: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    city: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    state: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    pincode: {
      type: DataTypes.STRING(10),
      allowNull: true,
    },
    country: {
      type: DataTypes.STRING,
      defaultValue: "India",
    },
    latitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    longitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    // Business logistics
    cuisineTypes: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
    },
    isVegOnly: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    isBoth: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    isOpen: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    isFeatured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    isAcceptingOrders: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    status: {
      type: DataTypes.ENUM(
        "PENDING_APPROVAL",
        "ACTIVE",
        "SUSPENDED",
        "CLOSED",
        "REJECTED",
      ),
      defaultValue: "PENDING_APPROVAL",
    },
    rejectionReason: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment:
        "Reason provided by admin when rejecting a restaurant application",
    },
    manualStatus: {
      type: DataTypes.STRING,
      defaultValue: "AUTO",
      comment:
        "AUTO (follow timings), OPEN (force open), CLOSED (force closed)",
    },
    rating: {
      type: DataTypes.DECIMAL(3, 2),
      defaultValue: 0.0,
      comment: "Derived from reviews; not manually updated",
    },
    ratingCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    totalOrdersCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    deliveryRadiusKm: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
    },
    openTime: {
      type: DataTypes.STRING,
      defaultValue: "09:00",
    },
    closeTime: {
      type: DataTypes.STRING,
      defaultValue: "23:00",
    },
    minOrderValue: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
    },
    avgPreparationTimeMins: {
      type: DataTypes.INTEGER,
      defaultValue: 20,
    },
    packagingFee: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
    },
    commissionRate: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
    },
    operationalHours: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: "Array of {open, close} pairs for multiple time slots",
    },
    // Compliance
    licenseNumber: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    gstin: {
      type: DataTypes.STRING(15),
      allowNull: true,
    },
    fssaiLicense: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    // Payment support
    supportsCod: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    supportsOnlinePayment: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    tableName: "restaurants",
    indexes: [{ fields: ["slug"] }, { fields: ["status"] }],
  },
);

export default Restaurant;
