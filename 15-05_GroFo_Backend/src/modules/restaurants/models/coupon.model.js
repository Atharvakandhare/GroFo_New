import { DataTypes } from 'sequelize';
import { sequelize } from '../../../config/database.js';

const Coupon = sequelize.define('Coupon', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
    },
    restaurantId: {
        type: DataTypes.UUID,
        allowNull: false,
    },
    code: {
        type: DataTypes.STRING(30),
        allowNull: false,
        comment: 'Coupon code e.g. SAVE20 - unique per restaurant',
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Customer-facing description shown in app',
    },
    discountType: {
        type: DataTypes.ENUM('PERCENTAGE', 'FLAT', 'MYSTERY', 'BOGO'),
        allowNull: false,
        defaultValue: 'PERCENTAGE',
    },
    discountValue: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
        comment: 'e.g. 20 means 20% off (PERCENTAGE) or ₹20 off (FLAT). 0 for BOGO.',
    },
    // --- BOGO Fields ---
    bogoBuyDishId: {
        type: DataTypes.UUID,
        allowNull: true,
        comment: 'BOGO: The dish the customer must purchase to trigger the deal',
    },
    bogoBuyQuantity: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 1,
        comment: 'BOGO: How many of the buy dish must be in the cart',
    },
    bogoFreeDishId: {
        type: DataTypes.UUID,
        allowNull: true,
        comment: 'BOGO: The dish the customer gets for free',
    },
    bogoFreeQuantity: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 1,
        comment: 'BOGO: How many free dishes are added',
    },
    minOrderValue: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0,
        comment: 'Minimum cart subtotal required to apply this coupon',
    },
    maxDiscountCap: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        comment: 'Max discount amount in ₹ — only relevant for PERCENTAGE coupons',
    },
    maxUses: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: 'Total redemption limit across all users. null = unlimited',
    },
    maxUsesPerUser: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 1,
        comment: 'How many times a single user can use this coupon',
    },
    usedCount: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        comment: 'Running total of redemptions',
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        comment: 'Owner-controlled toggle',
    },
    validFrom: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'Coupon becomes valid at this timestamp',
    },
    validUntil: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'Coupon expires at this timestamp',
    },
}, {
    tableName: 'coupons',
    tableName: 'coupons',
    indexes: [
        { fields: ['restaurantId'] },
        { fields: ['code', 'restaurantId'], unique: true },
    ],
});

export default Coupon;
