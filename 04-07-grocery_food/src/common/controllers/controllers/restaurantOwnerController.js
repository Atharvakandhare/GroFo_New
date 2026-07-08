import { sequelize } from '../../../config/database.js';
import { Op } from 'sequelize';
import {
    Restaurant, Dish, MenuCategory, DishSchedule, DishVariant,
    CustomizationGroup, CustomizationOption, MenuAuditLog
} from '../../../models/index.model.js';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Restaurant Owner Controller
 * Handles administrative and management tasks for restaurant owners.
 */

// 0. Create Restaurant Profile (Onboarding)
export const createProfile = async (req, res, next) => {
    try {
        const ownerId = req.user.id;

        // Check if user already has a restaurant
        const existing = await Restaurant.findOne({ where: { ownerId } });
        if (existing) {
            return res.status(400).json({ success: false, message: 'You already have a restaurant profile.' });
        }

        const {
            name, description,
            addressLine1, addressLine2,
            city, state, pincode,
            latitude, longitude,
            openTime, closeTime,
            operationalHours,
            phoneNumber,
            fssaiLicense,
            isVegOnly,
            isBoth
        } = req.body;

        const createData = {
            ownerId, name, description,
            addressLine1,
            addressLine2,
            city, state, pincode,
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
            openTime,
            closeTime,
            operationalHours: typeof operationalHours === 'string'
                ? JSON.parse(operationalHours)
                : operationalHours,
            phoneNumber,
            fssaiLicense,
            isVegOnly: isVegOnly === 'true' || isVegOnly === true,
            isBoth: isBoth === 'true' || isBoth === true,
            status: 'PENDING_APPROVAL' // Onboarded restaurants start as pending
        };

        if (req.file) {
            createData.coverImageUrl = `/public/uploads/restaurants/${req.file.filename}`;
        }

        const restaurant = await Restaurant.create(createData);
        res.status(201).json({ success: true, restaurant });
    } catch (error) {
        next(error);
    }
};

// 1. Get Managed Restaurant Profile
export const getProfile = async (req, res, next) => {
    try {
        const ownerId = req.user.id;
        // Prioritize ACTIVE status if duplicates exist
        const restaurant = await Restaurant.findOne({
            where: { ownerId },
            order: [
                [sequelize.literal("CASE WHEN status = 'ACTIVE' THEN 0 ELSE 1 END"), 'ASC'],
                ['updatedAt', 'DESC']
            ]
        });
        if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found for this owner.' });
        res.json(restaurant);
    } catch (error) {
        next(error);
    }
};

// 2. Update Restaurant Profile
export const updateProfile = async (req, res, next) => {
    try {
        const ownerId = req.user.id;
        const restaurant = await Restaurant.findOne({
            where: { ownerId },
            order: [
                [sequelize.literal("CASE WHEN status = 'ACTIVE' THEN 0 ELSE 1 END"), 'ASC'],
                ['updatedAt', 'DESC']
            ]
        });
        if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found.' });

        // --- Sanitization (Mass Assignment Prevention) ---
        // Accept both camelCase and legacy snake_case keys from clients
        const {
            name, description, city, state, pincode, latitude, longitude,
            addressLine1,
            addressLine2,
            openTime,
            closeTime,
            operationalHours,
            manualStatus,
            isAcceptingOrders,
            phoneNumber,
            fssaiLicense,
            isVegOnly,
            isBoth,
            cuisineTypes,
        } = req.body;

        const updateData = {
            name, description, city, state, pincode, latitude, longitude,
            addressLine1,
            addressLine2,
            openTime,
            closeTime,
            operationalHours: typeof operationalHours === 'string'
                ? JSON.parse(operationalHours)
                : operationalHours,
            manualStatus,
            isAcceptingOrders,
            phoneNumber,
            fssaiLicense,
            isVegOnly,
            isBoth,
            cuisineTypes,
        };

        // Remove undefined fields
        Object.keys(updateData).forEach(key => updateData[key] === undefined && delete updateData[key]);

        if (req.file) {
            updateData.coverImageUrl = `/public/uploads/restaurants/${req.file.filename}`;
        }

        await restaurant.update(updateData);
        res.json({ success: true, restaurant });
    } catch (error) {
        next(error);
    }
};

// 2.2 Update Restaurant Status
export const updateStatus = async (req, res, next) => {
    try {
        const ownerId = req.user.id;
        // Accept both camelCase and legacy snake_case
        const manualStatus = req.body.manualStatus;
        const restaurant = await Restaurant.findOne({ where: { ownerId } });
        if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found.' });

        await restaurant.update({ manualStatus });
        res.json({ success: true, restaurant });
    } catch (error) {
        next(error);
    }
};

// 2.5 Get All Categories
export const getCategories = async (req, res, next) => {
    try {
        // Already verified via verifyRestaurantOwnership middleware
        const restaurantId = req.managedRestaurant.id;
        const categories = await MenuCategory.findAll({ where: { restaurantId } });
        res.json(categories);
    } catch (error) {
        next(error);
    }
};

// 3. Upsert Menu Category
export const upsertCategory = async (req, res, next) => {
    try {
        const { id, name } = req.body;
        const restaurantId = req.managedRestaurant.id; // From middleware

        let category;
        if (id) {
            category = await MenuCategory.findOne({ where: { id, restaurantId } });
            if (!category) return res.status(404).json({ success: false, message: 'Category not found or access denied.' });
            await category.update({ name });
        } else {
            category = await MenuCategory.create({ name, restaurantId });
        }
        res.json({ success: true, category });
    } catch (error) {
        next(error);
    }
};

// 4. Delete Menu Category
export const deleteCategory = async (req, res, next) => {
    try {
        const { id } = req.params;
        const ownerId = req.user.id;

        // Complex check: join Category with Restaurant to verify ownership
        const category = await MenuCategory.findOne({
            where: { id },
            include: [{ model: Restaurant, where: { ownerId } }]
        });

        if (!category && req.user.role !== 'ADMIN') {
            return res.status(403).json({ success: false, message: 'Access Denied. You do not own this category.' });
        }

        await MenuCategory.destroy({ where: { id } });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
};

// 4.5. Toggle Menu Category Status
export const toggleCategory = async (req, res, next) => {
    try {
        // Accept both camelCase and legacy snake_case
        const isActive = req.body.isActive;
        const { id } = req.body;
        const ownerId = req.user.id;

        const category = await MenuCategory.findOne({
            where: { id },
            include: [{ model: Restaurant, where: { ownerId } }]
        });

        if (!category && req.user.role !== 'ADMIN') {
            return res.status(403).json({ success: false, message: 'Access Denied.' });
        }

        await category.update({ isActive });
        res.json({ success: true, isActive });
    } catch (error) {
        next(error);
    }
};

// 5. Upsert Dish (Complex)
export const upsertDish = async (req, res, next) => {
    const transaction = await sequelize.transaction();
    try {
        const { id } = req.body;
        const restaurantId = req.managedRestaurant.id; // From middleware
        let {
            name, description, price, categoryId,
            isVeg,
            preparationTimeMins,
            availableQuantity,
            halfPrice,
            isAvailable,
            variants, customizationGroups,
            schedulingType,
            schedulingConfig,
            addons
        } = req.body;

        // 1. Parse JSON fields if they are strings (from FormData)
        if (typeof variants === 'string') variants = JSON.parse(variants);
        if (typeof customizationGroups === 'string') customizationGroups = JSON.parse(customizationGroups);
        if (typeof schedulingConfig === 'string') schedulingConfig = JSON.parse(schedulingConfig);
        if (typeof addons === 'string') addons = JSON.parse(addons);

        // Ensure schedulingConfig is at least an empty object if provided
        if (schedulingConfig === null) schedulingConfig = {};

        // 1.5 Sanitize schedulingConfig to prevent Timezone/Date conversion issues
        if (schedulingConfig && typeof schedulingConfig === 'object') {
            const sanitized = {};
            // Handle root level (Daily/Fallback)
            if (schedulingConfig.startTime) sanitized.startTime = String(schedulingConfig.startTime);
            if (schedulingConfig.endTime) sanitized.endTime = String(schedulingConfig.endTime);

            // Handle daily rows (Weekly)
            const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
            WEEKDAYS.forEach(day => {
                if (schedulingConfig[day] && typeof schedulingConfig[day] === 'object') {
                    sanitized[day] = {
                        startTime: String(schedulingConfig[day].startTime || (sanitized.startTime || '09:00')),
                        endTime: String(schedulingConfig[day].endTime || (sanitized.endTime || '23:00')),
                        isActive: schedulingConfig[day].isActive !== false
                    };
                }
            });
            schedulingConfig = sanitized;
        }

        // 2. Handle Image Mapping
        let mainImageUrl = req.body.imageUrl;
        if (req.files) {
            const dishImageFile = req.files.find(f => f.fieldname === 'dishImage');
            if (dishImageFile) {
                mainImageUrl = `/public/uploads/dishes/${dishImageFile.filename}`;
            }
        }

        const dishPayload = {
            name, description,
            price: parseFloat(price) || 0,
            isVeg: isVeg === 'true' || isVeg === true,
            preparationTimeMins: parseInt(preparationTimeMins) || 15,
            restaurantId, categoryId,
            availableQuantity: availableQuantity ? parseInt(availableQuantity) : null,
            halfPrice: halfPrice ? parseFloat(halfPrice) : null,
            isAvailable: isAvailable === 'true' || isAvailable === true,
            availableAt: req.body.availableAt ? new Date(req.body.availableAt) : null,
            availableUntil: req.body.availableUntil ? new Date(req.body.availableUntil) : null,
            isManualMode: req.body.isManualMode === 'true' || req.body.isManualMode === true,
            imageUrl: mainImageUrl,
            schedulingType,
            schedulingConfig,
            addons: addons || []
        };

        let dish;
        if (id) {
            dish = await Dish.findByPk(id, { transaction });
            if (!dish) throw new Error('Dish not found');

            // Force Sequelize to detect JSON changes
            if (schedulingConfig) {
                dish.changed('schedulingConfig', true);
            }

            await dish.update(dishPayload, { transaction });
        } else {
            dish = await Dish.create(dishPayload, { transaction });
        }

        // 3. Sync Variants
        await DishVariant.destroy({ where: { dishId: dish.id }, transaction });
        if (variants && variants.length > 0) {
            const variantRecords = variants.map((v, idx) => {
                let vImg = v.imageUrl;
                if (req.files) {
                    const vFile = req.files.find(f => f.fieldname === `variantImage_${idx}`);
                    if (vFile) vImg = `/public/uploads/dishes/${vFile.filename}`;
                }
                return {
                    dishId: dish.id,
                    name: v.name,
                    price: parseFloat(v.price) || 0,
                    isAvailable: v.isAvailable !== false,
                    availableQuantity: v.availableQuantity ? parseInt(v.availableQuantity) : null,
                    imageUrl: vImg
                };
            });
            await DishVariant.bulkCreate(variantRecords, { transaction });
        }

        // 4. Sync Customization Groups and Options
        await CustomizationGroup.destroy({ where: { dishId: dish.id }, transaction });
        if (customizationGroups && customizationGroups.length > 0) {
            for (const groupData of customizationGroups) {
                const group = await CustomizationGroup.create({
                    dishId: dish.id,
                    name: groupData.name,
                    type: groupData.type,
                    minSelection: groupData.minSelection ?? 0,
                    maxSelection: groupData.maxSelection ?? 1,
                    isRequired: !!groupData.isRequired
                }, { transaction });

                if (groupData.options && groupData.options.length > 0) {
                    const optionRecords = groupData.options.map(opt => ({
                        groupId: group.id,
                        name: opt.name,
                        price: parseFloat(opt.price) || 0,
                        isAvailable: opt.isAvailable !== false,
                        isDefault: !!opt.isDefault
                    }));
                    await CustomizationOption.bulkCreate(optionRecords, { transaction });
                }
            }
        }

        await transaction.commit();
        res.json({ success: true, dish });
    } catch (error) {
        await transaction.rollback();
        next(error);
    }
};

/**
 * Dedicated route to update just the scheduling of a dish
 */
export const updateDishSchedule = async (req, res) => {
    const { id } = req.params;
    let { schedulingType, schedulingConfig } = req.body;

    try {
        const dish = await Dish.findByPk(id);
        if (!dish) {
            return res.status(404).json({ success: false, message: 'Dish not found' });
        }

        // Robust Sanitization
        if (schedulingConfig && typeof schedulingConfig === 'object') {
            const sanitized = {};
            if (schedulingConfig.startTime) sanitized.startTime = String(schedulingConfig.startTime);
            if (schedulingConfig.endTime) sanitized.endTime = String(schedulingConfig.endTime);

            const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
            WEEKDAYS.forEach(day => {
                if (schedulingConfig[day] && typeof schedulingConfig[day] === 'object') {
                    sanitized[day] = {
                        startTime: String(schedulingConfig[day].startTime || (sanitized.startTime || '09:00')),
                        endTime: String(schedulingConfig[day].endTime || (sanitized.endTime || '23:00')),
                        isActive: schedulingConfig[day].isActive !== false
                    };
                }
            });
            schedulingConfig = sanitized;
        }

        await dish.update({
            schedulingType: schedulingType || 'ALWAYS',
            schedulingConfig,
            isManualMode: false
        });

        // Force Sequelize change detection
        dish.changed('schedulingConfig', true);
        await dish.save();

        res.status(200).json({
            success: true,
            message: 'Schedule updated successfully',
            schedulingType: dish.schedulingType,
            schedulingConfig: dish.schedulingConfig
        });
    } catch (error) {
        console.error('Update Schedule error:', error);
        res.status(500).json({ success: false, message: 'Failed to update schedule' });
    }
};

// 5.5 Delete Dish
export const deleteDish = async (req, res, next) => {
    try {
        const { id } = req.params;
        const ownerId = req.user.id;

        const dish = await Dish.findOne({
            where: { id },
            include: [{ model: Restaurant, as: 'restaurant', where: { ownerId } }]
        });

        if (!dish && req.user.role !== 'ADMIN') {
            return res.status(403).json({ success: false, message: 'Access Denied.' });
        }

        await Dish.destroy({ where: { id } });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
};

// 6. Toggle Dish Availability
export const toggleDish = async (req, res, next) => {
    try {
        const { id } = req.params;
        const ownerId = req.user.id;

        // Accept both naming conventions
        const isAvailable = req.body.isAvailable;
        const availableAt = req.body.availableAt;
        const availableUntil = req.body.availableUntil;
        const isManualMode = req.body.isManualMode;

        const dish = await Dish.findOne({
            where: { id },
            include: [{ model: Restaurant, as: 'restaurant', where: { ownerId } }]
        });

        if (!dish && req.user.role !== 'ADMIN') {
            return res.status(403).json({ success: false, message: 'Access Denied.' });
        }

        await dish.update({
            isAvailable,
            availableAt: availableAt ? new Date(availableAt) : null,
            availableUntil: availableUntil ? new Date(availableUntil) : null,
            isManualMode: isManualMode !== undefined ? isManualMode : true
        });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
};

// 7. Manage Schedules
export const getSchedules = async (req, res, next) => {
    try {
        const restaurantId = req.managedRestaurant.id;
        const schedules = await DishSchedule.findAll({ where: { restaurantId } });
        res.json(schedules);
    } catch (error) {
        next(error);
    }
};

export const upsertSchedule = async (req, res, next) => {
    try {
        const { id, ...data } = req.body;
        const restaurantId = req.managedRestaurant.id;

        let schedule;
        if (id) {
            schedule = await DishSchedule.findOne({ where: { id, restaurantId } });
            if (!schedule) return res.status(403).json({ success: false, message: 'Access Denied.' });
            await schedule.update(data);
        } else {
            schedule = await DishSchedule.create({ ...data, restaurantId });
        }
        res.json({ success: true, schedule });
    } catch (error) {
        next(error);
    }
};

export const deleteSchedule = async (req, res, next) => {
    try {
        const { id } = req.params;
        const ownerId = req.user.id;

        const schedule = await DishSchedule.findOne({
            where: { id },
            include: [{ model: Restaurant, where: { ownerId } }]
        });

        if (!schedule && req.user.role !== 'ADMIN') {
            return res.status(403).json({ success: false, message: 'Access Denied.' });
        }

        await DishSchedule.destroy({ where: { id } });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
};

// 8. Menu Audit Logs
export const getAuditLogs = async (req, res, next) => {
    try {
        const restaurantId = req.managedRestaurant.id;
        const logs = await MenuAuditLog.findAll({
            where: { restaurantId },
            order: [['createdAt', 'DESC']],
            limit: 50
        });
        res.json(logs);
    } catch (error) {
        next(error);
    }
};

// 9. AI & Search Features
export const imageSearch = async (req, res, next) => {
    try {
        const { query } = req.query;
        if (!query) return res.status(400).json({ success: false, message: 'Query required' });

        const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
        const cx = process.env.GOOGLE_SEARCH_ENGINE_ID;

        let images = [];

        // Try Google Custom Search
        try {
            if (apiKey && cx) {
                const response = await axios.get(`https://www.googleapis.com/customsearch/v1`, {
                    params: {
                        key: apiKey,
                        cx: cx,
                        q: query + " dish food",
                        searchType: 'image',
                        num: 10,
                        safe: 'active'
                    }
                });
                if (response.data.items) {
                    images = response.data.items.map(item => item.link);
                }
            }
        } catch (err) {
            console.warn(`[AI SEARCH FAIL] Google API error, using fallback.`);
        }

        // Fallback to local foodImages.json
        if (images.length === 0) {
            const foodImagesPath = path.join(__dirname, '../../../shared/resources/foodImages.json');
            if (fs.existsSync(foodImagesPath)) {
                const localData = JSON.parse(fs.readFileSync(foodImagesPath, 'utf8'));
                const qLower = query.toLowerCase();
                const key = Object.keys(localData).find(k => qLower.includes(k)) || 'generic';
                images = localData[key];
            }
        }

        res.json(images);
    } catch (error) {
        next(error);
    }
};

export const googleSearch = async (req, res, next) => {
    try {
        const { query } = req.query;
        const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
        const cx = process.env.GOOGLE_SEARCH_ENGINE_ID;

        if (!apiKey || !cx) return res.json([]);

        const response = await axios.get(`https://www.googleapis.com/customsearch/v1`, {
            params: { key: apiKey, cx: cx, q: query }
        });

        const suggestions = (response.data.items || []).map(item => ({
            title: item.title,
            snippet: item.snippet
        }));

        res.json(suggestions);
    } catch (error) {
        next(error);
    }
};

export const generateDescription = async (req, res, next) => {
    try {
        const { name } = req.body;
        if (!name) return res.status(400).json({ success: false, message: 'Dish name required' });

        const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
        const cx = process.env.GOOGLE_SEARCH_ENGINE_ID;

        let description = `A delicious and authentic ${name} prepared with fresh ingredients and traditional spices. Perfectly balanced and full of flavor.`;

        if (apiKey && cx) {
            try {
                const searchRes = await axios.get(`https://www.googleapis.com/customsearch/v1`, {
                    params: { key: apiKey, cx: cx, q: `${name} dish typical ingredients and taste description` }
                });

                const snippets = (searchRes.data.items || []).slice(0, 3).map(item => item.snippet).join(" ");

                if (snippets) {
                    const cleaned = snippets
                        .replace(/https?:\/\/\S+/g, '')
                        .replace(/[^\w\s.,!]/g, '')
                        .split('.')
                        .filter(s => s.trim().length > 20)
                        .slice(0, 2)
                        .join('. ') + '.';
                    if (cleaned.length > 20) description = cleaned;
                }
            } catch (err) {
                console.warn(`[AI DESC FAIL] Search error, using fallback.`);
            }
        }

        res.json({ success: true, description });
    } catch (error) {
        next(error);
    }
};

// 10. Get Full Menu (Unfiltered for Owners)
export const getFullMenu = async (req, res, next) => {
    try {
        const { restaurantId } = req.params;
        const restaurant = await Restaurant.findOne({
            where: { id: restaurantId },
            include: [
                { model: MenuCategory, as: 'menuCategories', separate: true },
                {
                    model: Dish,
                    as: 'dishes',
                    separate: true,
                    include: [
                        { model: DishVariant, as: 'variants' },
                        {
                            model: CustomizationGroup,
                            as: 'customizationGroups',
                            include: [{ model: CustomizationOption, as: 'options' }]
                        }
                    ]
                },
                {
                    model: DishSchedule,
                    as: 'schedules',
                    separate: true,
                    required: false,
                    order: [['sortOrder', 'ASC']]
                }
            ]
        });

        if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found' });

        // Ownership check
        if (restaurant.ownerId !== req.user.id && req.user.role !== 'ADMIN') {
            if (req.user.role === 'STAFF' && req.staffPermissions?.viewMenu) {
                // Allow STAFF with viewMenu permission
            } else {
                return res.status(403).json({ success: false, message: 'Access denied' });
            }
        }

        res.json(restaurant);
    } catch (error) {
        next(error);
    }
};
