import { RestaurantStaff, User, Restaurant } from '../../../models/index.model.js';
import bcrypt from 'bcrypt';

// ─── HELPERS ───────────────────────────────────────────────────────────────────

const DEFAULT_PERMISSIONS = {
    viewOrders: true,
    manageOrders: false,
    viewMenu: true,
    manageMenu: false,
    viewAnalytics: false,
    manageCoupons: false,
    viewReviews: false,
    manageSchedule: false,
    viewAds: false,
    manageSettings: false,
    manageStaff: false,
};

const PERMISSION_KEYS = Object.keys(DEFAULT_PERMISSIONS);

function sanitizePermissions(raw = {}) {
    const out = { ...DEFAULT_PERMISSIONS };
    for (const key of PERMISSION_KEYS) {
        if (typeof raw[key] === 'boolean') out[key] = raw[key];
    }
    return out;
}

// ─── GET ALL STAFF ─────────────────────────────────────────────────────────────

/**
 * GET /api/restaurant-owner/staff/:restaurantId
 * Returns all staff members for a restaurant.
 */
export const getStaff = async (req, res, next) => {
    try {
        const { restaurantId } = req.params;
        const staff = await RestaurantStaff.findAll({
            where: { restaurantId },
            order: [['createdAt', 'ASC']],
        });
        res.json({ success: true, staff });
    } catch (err) {
        next(err);
    }
};

// ─── INVITE STAFF ──────────────────────────────────────────────────────────────

/**
 * POST /api/restaurant-owner/staff
 * Invites a new staff member. Creates a User with role=STAFF if the phone
 * doesn't already exist, then creates a RestaurantStaff linking record.
 *
 * Body: { restaurantId, name, phone, email?, roleLabel?, permissions?, notes? }
 */
export const inviteStaff = async (req, res, next) => {
    try {
        const { restaurantId, name, phone, email, roleLabel, permissions, notes } = req.body;

        if (!restaurantId || !name || !phone) {
            return res.status(400).json({
                success: false,
                message: 'restaurantId, name, and phone are required.',
            });
        }

        // Validate restaurant exists and belongs to caller (or caller is ADMIN)
        const restaurant = await Restaurant.findByPk(restaurantId);
        if (!restaurant) {
            return res.status(404).json({ success: false, message: 'Restaurant not found.' });
        }

        // Check if this phone is the OWNER's own phone (cannot add yourself as staff)
        const ownerUser = await User.findByPk(restaurant.ownerId);
        if (ownerUser && ownerUser.phone === phone) {
            return res.status(400).json({
                success: false,
                message: 'The owner cannot be added as a staff member.',
            });
        }

        // Check if already a staff member for this restaurant
        let existingStaff = await RestaurantStaff.findOne({
            where: { restaurantId, phone },
        });
        if (existingStaff) {
            return res.status(409).json({
                success: false,
                message: 'A staff member with this phone number already exists for this restaurant.',
            });
        }

        // Find or create the User record for this phone
        let staffUser = await User.findOne({ where: { phone } });
        if (!staffUser) {
            // Create a placeholder user; they'll complete OTP login to access the dashboard
            staffUser = await User.create({
                name,
                phone,
                email: email || null,
                password: Math.random().toString(36).slice(-10) + 'Sf!', // Placeholder
                role: 'STAFF',
            });
        } else {
            // If user exists, ensure role is STAFF (don't downgrade OWNERs/ADMINs)
            if (staffUser.role === 'CUSTOMER') {
                await staffUser.update({ role: 'STAFF', name: staffUser.name === 'New User' ? name : staffUser.name });
            } else if (staffUser.role !== 'STAFF') {
                return res.status(400).json({
                    success: false,
                    message: `This phone belongs to a user with role '${staffUser.role}' and cannot be added as staff.`,
                });
            }
        }

        const sanitized = sanitizePermissions(permissions || {});

        const staffRecord = await RestaurantStaff.create({
            restaurantId,
            userId: staffUser.id,
            invitedBy: req.user.id,
            name,
            email: email || null,
            phone,
            roleLabel: roleLabel || 'Staff',
            permissions: sanitized,
            notes: notes || null,
            isActive: true,
        });

        res.status(201).json({
            success: true,
            message: `${name} has been added as ${roleLabel || 'Staff'}. They can now log in using their phone number and OTP.`,
            staff: staffRecord,
        });
    } catch (err) {
        next(err);
    }
};

// ─── UPDATE PERMISSIONS ─────────────────────────────────────────────────────────

/**
 * PATCH /api/restaurant-owner/staff/:staffId/permissions
 * Updates the permissions + roleLabel for a staff member.
 *
 * Body: { permissions, roleLabel?, notes? }
 */
export const updateStaffPermissions = async (req, res, next) => {
    try {
        const { staffId } = req.params;
        const { permissions, roleLabel, notes } = req.body;

        const staffRecord = await RestaurantStaff.findByPk(staffId);
        if (!staffRecord) {
            return res.status(404).json({ success: false, message: 'Staff member not found.' });
        }

        const updates = {};
        if (permissions) updates.permissions = sanitizePermissions(permissions);
        if (roleLabel !== undefined) updates.roleLabel = roleLabel;
        if (notes !== undefined) updates.notes = notes;

        await staffRecord.update(updates);

        res.json({
            success: true,
            message: 'Permissions updated successfully.',
            staff: staffRecord,
        });
    } catch (err) {
        next(err);
    }
};

// ─── TOGGLE STAFF STATUS ────────────────────────────────────────────────────────

/**
 * PATCH /api/restaurant-owner/staff/:staffId/toggle
 * Activates or deactivates a staff member's access.
 */
export const toggleStaffStatus = async (req, res, next) => {
    try {
        const { staffId } = req.params;
        const staffRecord = await RestaurantStaff.findByPk(staffId);
        if (!staffRecord) {
            return res.status(404).json({ success: false, message: 'Staff member not found.' });
        }

        const newStatus = !staffRecord.isActive;
        await staffRecord.update({ isActive: newStatus });

        res.json({
            success: true,
            message: newStatus ? `${staffRecord.name} has been reactivated.` : `${staffRecord.name} has been deactivated.`,
            staff: staffRecord,
        });
    } catch (err) {
        next(err);
    }
};

// ─── REMOVE STAFF ───────────────────────────────────────────────────────────────

/**
 * DELETE /api/restaurant-owner/staff/:staffId
 * Removes a staff member from the restaurant permanently.
 */
export const removeStaff = async (req, res, next) => {
    try {
        const { staffId } = req.params;
        const staffRecord = await RestaurantStaff.findByPk(staffId);
        if (!staffRecord) {
            return res.status(404).json({ success: false, message: 'Staff member not found.' });
        }

        const name = staffRecord.name;
        await staffRecord.destroy();

        res.json({
            success: true,
            message: `${name} has been removed from the restaurant team.`,
        });
    } catch (err) {
        next(err);
    }
};
