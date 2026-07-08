import { DataTypes } from 'sequelize';
import { sequelize } from '../../../config/database.js';

const MenuAuditLog = sequelize.define('MenuAuditLog', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
    },
    restaurantId: {
        type: DataTypes.UUID,
        allowNull: false,
    },
    changedBy: {
        type: DataTypes.UUID,
        allowNull: false,
        comment: 'The user ID (owner/staff) who made the change'
    },
    entityType: {
        type: DataTypes.ENUM('DISH', 'CATEGORY'),
        allowNull: false,
    },
    entityId: {
        type: DataTypes.UUID,
        allowNull: false,
    },
    entityName: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: 'Snapshot of the name for quick display'
    },
    action: {
        type: DataTypes.ENUM('CREATE', 'UPDATE', 'DELETE', 'TOGGLE'),
        allowNull: false,
    },
    changes: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Stores the fields changed: { field: { old, new } }'
    },
    metadata: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Additional context like IP, browser, or related entity IDs'
    }
}, {
    tableName: 'menu_audit_logs',
    updatedAt: false, // Audit logs are immutable
});

export default MenuAuditLog;
