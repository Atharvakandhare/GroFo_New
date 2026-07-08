import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * RestaurantStaff Model
 * Links a User (role=STAFF) to a Restaurant with granular permissions.
 * Each row represents one staff member's access to one restaurant.
 */
const RestaurantStaff = sequelize.define(
  "RestaurantStaff",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    restaurantId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: "Linked User record (role=STAFF) used for OTP login",
    },
    invitedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      comment: "ownerId who created this staff record",
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: "Display name for this staff member",
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "Optional contact email address",
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
      comment: "Phone number used for OTP login — mirrors User.phone",
    },
    roleLabel: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: "Staff",
      comment: "Custom role label: Manager, Cashier, Kitchen Staff, etc.",
    },
    permissions: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {
        // Orders
        viewOrders: true,
        manageOrders: false,
        // Menu
        viewMenu: true,
        manageMenu: false,
        // Business
        viewAnalytics: false,
        manageCoupons: false,
        viewReviews: false,
        manageSchedule: false,
        // Restaurant-level
        viewAds: false,
        manageSettings: false,
        // Staff management
        manageStaff: false,
      },
      comment: "Granular per-feature permission flags",
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "Whether this staff member can currently log in",
    },
    lastSeenAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "Updated on each successful staff login",
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Owner notes about this staff member",
    },
  },
  {
    tableName: "restaurant_staff",
    indexes: [
      { fields: ["restaurantId"] },
      { fields: ["userId"] },
      {
        unique: true,
        fields: ["restaurantId", "userId"],
        name: "restaurant_staff_unique_pair",
      },
    ],
  },
);

export default RestaurantStaff;
