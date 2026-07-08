import { Coupon, CouponUsage, Restaurant, Dish } from '../../../models/index.model.js';
import { Op } from 'sequelize';

// 1. List all coupons for a restaurant
export const getCoupons = async (req, res, next) => {
    try {
        const restaurantId = req.managedRestaurant.id;

        const coupons = await Coupon.findAll({
            where: { restaurantId },
            order: [['createdAt', 'DESC']],
        });

        res.json(coupons);
    } catch (error) {
        next(error);
    }
};

// 2. Create or update a coupon
export const upsertCoupon = async (req, res, next) => {
    try {
        const restaurantId = req.managedRestaurant.id;
        
        // Use strict camelCase
        const id = req.body.id;
        const code = req.body.code;
        const description = req.body.description;
        const discountType = req.body.discountType;
        const discountValue = req.body.discountValue;
        const minOrderValue = req.body.minOrderValue;
        const maxDiscountCap = req.body.maxDiscountCap;
        const maxUses = req.body.maxUses;
        const maxUsesPerUser = req.body.maxUsesPerUser;
        const isActive = req.body.isActive;
        const validFrom = req.body.validFrom;
        const validUntil = req.body.validUntil;
        
        // BOGO fields
        const bogoBuyDishId = req.body.bogoBuyDishId;
        const bogoBuyQuantity = req.body.bogoBuyQuantity;
        const bogoFreeDishId = req.body.bogoFreeDishId;
        const bogoFreeQuantity = req.body.bogoFreeQuantity;

        if (!code || !discountType) {
            return res.status(400).json({ success: false, message: 'code and discountType are required' });
        }

        // BOGO validation
        if (discountType === 'BOGO') {
            if (!bogoBuyDishId || !bogoFreeDishId) {
                return res.status(400).json({ success: false, message: 'BOGO coupons require bogoBuyDishId and bogoFreeDishId' });
            }
            // Ensure both dishes belong to this restaurant
            const [buyDish, freeDish] = await Promise.all([
                Dish.findOne({ where: { id: bogoBuyDishId, restaurantId } }),
                Dish.findOne({ where: { id: bogoFreeDishId, restaurantId } }),
            ]);
            if (!buyDish) return res.status(400).json({ success: false, message: 'Buy dish not found in this restaurant.' });
            if (!freeDish) return res.status(400).json({ success: false, message: 'Free dish not found in this restaurant.' });
        } else if (discountValue === undefined || discountValue === null) {
            return res.status(400).json({ success: false, message: 'discountValue is required for non-BOGO coupons' });
        }

        const upperCode = code.trim().toUpperCase();

        const existing = await Coupon.findOne({
            where: {
                restaurantId,
                code: upperCode,
                ...(id ? { id: { [Op.ne]: id } } : {}),
            }
        });

        if (existing) {
            return res.status(409).json({ success: false, message: `Coupon code "${upperCode}" already exists for this restaurant.` });
        }

        const couponData = {
            code: upperCode,
            description,
            discountType,
            discountValue: discountType === 'BOGO' ? 0 : (parseFloat(discountValue) || 0),
            minOrderValue: minOrderValue || 0,
            maxDiscountCap: maxDiscountCap || null,
            maxUses: maxUses || null,
            maxUsesPerUser: maxUsesPerUser || 1,
            validFrom: validFrom || null,
            validUntil: validUntil || null,
            // BOGO
            bogoBuyDishId: discountType === 'BOGO' ? bogoBuyDishId : null,
            bogoBuyQuantity: discountType === 'BOGO' ? (parseInt(bogoBuyQuantity) || 1) : null,
            bogoFreeDishId: discountType === 'BOGO' ? bogoFreeDishId : null,
            bogoFreeQuantity: discountType === 'BOGO' ? (parseInt(bogoFreeQuantity) || 1) : null,
        };

        let coupon;
        if (id) {
            coupon = await Coupon.findOne({ where: { id, restaurantId } });
            if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
            await coupon.update({
                ...couponData,
                isActive: isActive !== undefined ? isActive : coupon.isActive,
            });
        } else {
            coupon = await Coupon.create({
                restaurantId,
                ...couponData,
                isActive: isActive !== undefined ? isActive : true,
            });
        }

        res.json({ success: true, coupon });
    } catch (error) {
        next(error);
    }
};

// 3. Delete a coupon
export const deleteCoupon = async (req, res, next) => {
    try {
        const { id } = req.params;
        const restaurantId = req.managedRestaurant.id;
        const coupon = await Coupon.findOne({ where: { id, restaurantId } });
        if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
        await coupon.destroy();
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
};

// 4. Toggle active status
export const toggleCoupon = async (req, res, next) => {
    try {
        const { id } = req.body;
        const restaurantId = req.managedRestaurant.id;
        const coupon = await Coupon.findOne({ where: { id, restaurantId } });
        if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
        await coupon.update({ isActive: !coupon.isActive });
        res.json({ success: true, isActive: coupon.isActive });
    } catch (error) {
        next(error);
    }
};

// 5. PUBLIC: Validate a coupon code at checkout
export const validateCoupon = async (req, res, next) => {
    try {
        const { code, restaurantId, userId } = req.body;
        const cartTotal = req.body.cartTotal;
        const cartItems = req.body.cartItems;

        if (!code || !restaurantId || !userId || cartTotal === undefined) {
            return res.status(400).json({ success: false, message: 'code, restaurantId, userId, and cartTotal are required' });
        }

        const coupon = await Coupon.findOne({
            where: { code: code.trim().toUpperCase(), restaurantId }
        });

        if (!coupon) return res.status(404).json({ valid: false, message: 'Invalid coupon code.' });
        if (!coupon.isActive) return res.status(400).json({ valid: false, message: 'This coupon is currently inactive.' });

        const now = new Date();
        if (coupon.validFrom && now < new Date(coupon.validFrom)) {
            return res.status(400).json({ valid: false, message: `This coupon is not valid yet. It starts on ${new Date(coupon.validFrom).toLocaleDateString()}.` });
        }
        if (coupon.validUntil && now > new Date(coupon.validUntil)) {
            return res.status(400).json({ valid: false, message: 'This coupon has expired.' });
        }
        if (parseFloat(cartTotal) < parseFloat(coupon.minOrderValue)) {
            return res.status(400).json({ valid: false, message: `Minimum order value of ₹${coupon.minOrderValue} required for this coupon.` });
        }
        if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
            return res.status(400).json({ valid: false, message: 'This coupon has reached its maximum usage limit.' });
        }
        if (coupon.maxUsesPerUser !== null) {
            const userUsageCount = await CouponUsage.count({ where: { couponId: coupon.id, userId } });
            if (userUsageCount >= coupon.maxUsesPerUser) {
                return res.status(400).json({ valid: false, message: 'You have already used this coupon the maximum number of times.' });
            }
        }

        // --- Calculate discount ---
        let discountAmount = 0;
        let appliedDiscountValue = parseFloat(coupon.discountValue);
        let bogoFreeDish = null;

        if (coupon.discountType === 'BOGO') {
            const [buyDish, freeDish] = await Promise.all([
                Dish.findByPk(coupon.bogoBuyDishId),
                Dish.findByPk(coupon.bogoFreeDishId),
            ]);

            if (!buyDish || !freeDish) {
                return res.status(400).json({ valid: false, message: 'BOGO deal configuration is invalid. Contact the restaurant.' });
            }

            const buyQtyRequired = coupon.bogoBuyQuantity || 1;
            const cartItemsArr = Array.isArray(cartItems) ? cartItems : [];
            const cartBuyItem = cartItemsArr.find(item => item.id === coupon.bogoBuyDishId || item.dishId === coupon.bogoBuyDishId);
            const cartBuyQty = cartBuyItem ? (cartBuyItem.quantity || 0) : 0;

            if (cartBuyQty < buyQtyRequired) {
                return res.status(400).json({
                    valid: false,
                    message: `This BOGO deal requires ${buyQtyRequired}x "${buyDish.name}" in your cart. You currently have ${cartBuyQty}.`,
                });
            }

            const freeQty = coupon.bogoFreeQuantity || 1;
            discountAmount = parseFloat(freeDish.price) * freeQty;
            discountAmount = Math.min(discountAmount, parseFloat(cartTotal));
            appliedDiscountValue = discountAmount;

            bogoFreeDish = {
                id: freeDish.id,
                name: freeDish.name,
                price: parseFloat(freeDish.price),
                imageUrl: freeDish.imageUrl,
                isVeg: freeDish.isVeg,
                quantity: freeQty,
                isFreeItem: true,
            };

        } else if (coupon.discountType === 'MYSTERY') {
            const seedString = `${userId}-${coupon.id}`;
            let hash = 0;
            for (let i = 0; i < seedString.length; i++) {
                hash = ((hash << 5) - hash) + seedString.charCodeAt(i);
                hash |= 0;
            }
            const stableHash = Math.abs(hash);
            const maxPercent = parseFloat(coupon.discountValue);
            const minPercent = 5;
            const randomPercent = (stableHash % (maxPercent - minPercent + 1)) + minPercent;
            appliedDiscountValue = randomPercent;
            discountAmount = (parseFloat(cartTotal) * randomPercent) / 100;
        } else if (coupon.discountType === 'PERCENTAGE') {
            discountAmount = (parseFloat(cartTotal) * parseFloat(coupon.discountValue)) / 100;
        } else {
            discountAmount = parseFloat(coupon.discountValue);
        }

        if (coupon.discountType !== 'FLAT' && coupon.discountType !== 'BOGO' && coupon.maxDiscountCap) {
            discountAmount = Math.min(discountAmount, parseFloat(coupon.maxDiscountCap));
        }

        discountAmount = Math.min(discountAmount, parseFloat(cartTotal));

        const message = coupon.discountType === 'BOGO'
            ? `🎉 BOGO applied! ${bogoFreeDish.quantity}x "${bogoFreeDish.name}" added FREE to your cart!`
            : coupon.discountType === 'MYSTERY'
                ? `Mystery revealed! You got ${appliedDiscountValue}% off. Save ₹${discountAmount.toFixed(2)}.`
                : `Coupon applied! You save ₹${discountAmount.toFixed(2)}.`;

        res.json({
            valid: true,
            couponId: coupon.id,
            code: coupon.code,
            description: coupon.description,
            discountType: coupon.discountType,
            discountValue: appliedDiscountValue,
            maxDiscountValue: coupon.discountValue,
            discountAmount: parseFloat(discountAmount.toFixed(2)),
            message,
            bogoFreeDish,
        });
    } catch (error) {
        next(error);
    }
};

// 6. PUBLIC: Get all active coupons for a restaurant
export const getPublicCoupons = async (req, res, next) => {
    try {
        const { restaurantId } = req.params;
        if (!restaurantId) return res.status(400).json({ success: false, message: 'restaurantId is required' });

        const now = new Date();
        const coupons = await Coupon.findAll({
            where: {
                restaurantId,
                isActive: true,
                [Op.and]: [
                    { [Op.or]: [{ validFrom: null }, { validFrom: { [Op.lte]: now } }] },
                    { [Op.or]: [{ validUntil: null }, { validUntil: { [Op.gte]: now } }] },
                ]
            },
            order: [['discountValue', 'DESC']],
        });

        res.json(coupons);
    } catch (error) {
        next(error);
    }
};
