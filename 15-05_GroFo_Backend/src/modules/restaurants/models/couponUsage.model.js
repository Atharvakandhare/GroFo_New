import { DataTypes } from 'sequelize';
import { sequelize } from '../../../config/database.js';

/**
 * Tracks individual coupon usage per user.
 * Enforces the max_uses_per_user limit at validation time.
 */
const CouponUsage = sequelize.define('CouponUsage', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
    },
    couponId: {
        type: DataTypes.UUID,
        allowNull: false,
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
    },
    orderId: {
        type: DataTypes.UUID,
        allowNull: true,
        comment: 'The order this redemption was used on',
    },
    discountApplied: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        comment: 'The actual ₹ discount given on this specific order',
    },
}, {
    tableName: 'coupon_usages',
    updatedAt: false,
    indexes: [
        { fields: ['couponId', 'userId'] },
    ],
});

export default CouponUsage;
