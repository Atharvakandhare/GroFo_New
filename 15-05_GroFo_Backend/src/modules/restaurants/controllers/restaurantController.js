import { sequelize, Restaurant, MenuCategory, Dish, DishVariant, DishSchedule, CustomizationGroup, CustomizationOption, Coupon } from '../../../models/index.model.js';
import { Op } from 'sequelize';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Restaurant Controller (Public)
 * Handles public-facing restaurant discovery and menu viewing.
 */
export const getAllRestaurants = async (req, res, next) => {
    console.log(`[getAllRestaurants] Request received: ${JSON.stringify(req.query)}`);
    try {
        const { lat, lng, sortBy, category, filter } = req.query;
        
        let order = [];
        let attributes = { include: [] };
        let where = { status: 'ACTIVE' };
        let include = [];

        if (category) {
            where.cuisineTypes = { [Op.contains]: [category] };
        }

        // 1. Filter Logic
        if (filter === 'minOffer100') {
            include.push({
                model: Coupon,
                as: 'coupons',
                where: {
                    isActive: true,
                    discountValue: { [Op.gte]: 100 },
                    discountType: 'FLAT'
                },
                required: true
            });
        } else if (filter === 'discount50') {
            include.push({
                model: Coupon,
                as: 'coupons',
                where: {
                    isActive: true,
                    discountValue: { [Op.gte]: 50 },
                    discountType: 'PERCENTAGE'
                },
                required: true
            });
        } else if (filter === 'bogo') {
            include.push({
                model: Coupon,
                as: 'coupons',
                where: {
                    isActive: true,
                    discountType: 'BOGO'
                },
                required: true
            });
        } else if (filter === 'fastDelivery') {
            where.avgPreparationTimeMins = { [Op.lte]: 20 };
        }

        // 2. Distance Calculation (if lat/lng provided)
        if (lat && lng) {
            const distanceSql = `6371 * acos(cos(radians(${lat})) * cos(radians(latitude)) * cos(radians(longitude) - radians(${lng})) + sin(radians(${lat})) * sin(radians(latitude)))`;
            attributes.include.push([sequelize.literal(distanceSql), 'distance']);
        }

        // 3. Sorting Logic
        switch (sortBy) {
            case 'distance':
                if (lat && lng) order.push([sequelize.literal('distance'), 'ASC']);
                break;
            case 'rating':
                // Combination of rating and review count
                order.push([sequelize.literal('(rating * 10 + log("ratingCount" + 1) * 2)'), 'DESC']);
                break;
            case 'newest':
                order.push(['createdAt', 'DESC']);
                break;
            default:
                // Default: Popularity/Rating mix
                order.push([sequelize.literal('(rating * 10 + log("ratingCount" + 1) * 2)'), 'DESC']);
        }

        const restaurants = await Restaurant.findAll({
            where,
            attributes,
            include,
            order,
            limit: 50
        });
        
        res.json(restaurants);
    } catch (error) {
        next(error);
    }
};

export const searchRestaurants = async (req, res, next) => {
    try {
        const { q, lat, lng, sortBy, maxDistance, minPrice, maxPrice } = req.body;
        const query = (q || '').trim();
        if (!query) return res.json([]);

        // Resolve distance SQL if coordinates provided
        const distanceSql = (lat && lng) 
            ? `6371 * acos(cos(radians(${lat})) * cos(radians(latitude)) * cos(radians(longitude) - radians(${lng})) + sin(radians(${lat})) * sin(radians(latitude)))`
            : null;

        // 1. Find restaurants matching by name
        let restaurantWhere = { 
            name: { [Op.iLike]: `%${query}%` },
            status: 'ACTIVE'
        };
        
        // Add distance filter if requested
        if (distanceSql && maxDistance) {
            restaurantWhere[Op.and] = [
                sequelize.where(sequelize.literal(distanceSql), { [Op.lte]: parseFloat(maxDistance) })
            ];
        }

        const restaurantsByName = await Restaurant.findAll({
            where: restaurantWhere,
            attributes: {
                include: distanceSql ? [[sequelize.literal(distanceSql), 'distance']] : []
            }
        });

        // 2. Find dishes matching by name
        let dishWhere = {
            name: { [Op.iLike]: `%${query}%` },
            isAvailable: true
        };
        if (minPrice) dishWhere.price = { ...dishWhere.price, [Op.gte]: parseFloat(minPrice) };
        if (maxPrice) dishWhere.price = { ...dishWhere.price, [Op.lte]: parseFloat(maxPrice) };

        const matchingDishes = await Dish.findAll({
            where: dishWhere,
            include: [{
                model: Restaurant,
                as: 'restaurant',
                where: { status: 'ACTIVE' },
                attributes: {
                    include: distanceSql ? [[sequelize.literal(distanceSql), 'distance']] : []
                }
            }]
        });

        // 3. Combine and Deduplicate
        const restaurantMap = new Map();

        // Add restaurants matched by name
        restaurantsByName.forEach(r => {
            const data = r.toJSON();
            restaurantMap.set(data.id, { ...data, matchingDishes: [], minMatchingPrice: null });
        });

        // Add restaurants matched via dishes
        matchingDishes.forEach(dish => {
            const restaurant = dish.restaurant.toJSON();
            
            // Check distance again for dish-matched restaurants if distanceSql is present
            if (maxDistance && restaurant.distance > parseFloat(maxDistance)) return;

            if (!restaurantMap.has(restaurant.id)) {
                restaurantMap.set(restaurant.id, { ...restaurant, matchingDishes: [], minMatchingPrice: Infinity });
            }
            
            const entry = restaurantMap.get(restaurant.id);
            entry.matchingDishes.push({
                id: dish.id,
                name: dish.name,
                price: parseFloat(dish.price),
                isVeg: dish.isVeg
            });
            
            // Track minimum matching dish price for sorting
            if (entry.minMatchingPrice === null || dish.price < entry.minMatchingPrice) {
                entry.minMatchingPrice = parseFloat(dish.price);
            }
        });

        // 4. Transform Map to Array and Sort
        let results = Array.from(restaurantMap.values());

        results.sort((a, b) => {
            if (sortBy === 'priceLowToHigh') {
                return (a.minMatchingPrice || 0) - (b.minMatchingPrice || 0);
            }
            if (sortBy === 'priceHighToLow') {
                return (b.minMatchingPrice || 0) - (a.minMatchingPrice || 0);
            }
            if (sortBy === 'distance' && distanceSql) {
                return (a.distance || 0) - (b.distance || 0);
            }
            if (sortBy === 'rating') {
                const score = (r) => (r.rating * 10 + Math.log10((r.ratingCount || 0) + 1) * 2);
                return score(b) - score(a);
            }
            // Default: Combined Score
            const defaultScore = (r) => (r.rating * 10 + Math.log10((r.ratingCount || 0) + 1) * 2);
            return defaultScore(b) - defaultScore(a);
        });

        res.json(results);
    } catch (error) {
        next(error);
    }
};

export const getRestaurantDetails = async (req, res, next) => {
    try {
        const { id } = req.params;
        console.log(`[getRestaurantDetails] Fetching details for restaurant: ${id}`);
        const restaurant = await Restaurant.findOne({
            where: { id, status: 'ACTIVE' },
            include: [
                { model: MenuCategory, as: 'menuCategories', separate: true },
                { 
                    model: Dish, 
                    as: 'dishes', 
                    separate: true,
                    where: { isAvailable: true }, // Public only sees available dishes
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
                    where: { isActive: true },
                    required: false,
                    order: [['sortOrder', 'ASC']]
                }
            ]
        });
        if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });
        res.json(restaurant);
    } catch (error) {
        next(error);
    }
};

export const searchDishImages = async (req, res) => {
    try {
        const { query } = req.query;
        if (!query) return res.json([]);

        const foodLibraryPath = path.join(__dirname, '../../../shared/resources/foodImages.json');
        const foodLibrary = JSON.parse(fs.readFileSync(foodLibraryPath, 'utf8'));
        
        const searchWords = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
        
        let scoredItems = [];
        for (const itemKey in foodLibrary) {
            let score = 0;
            const itemWords = itemKey.toLowerCase().split(/\s+/);
            searchWords.forEach(sw => { if (itemWords.some(iw => iw.includes(sw) || sw.includes(iw))) score += 2; });
            if (score > 0) scoredItems.push({ itemKey, score });
        }

        scoredItems.sort((a, b) => b.score - a.score);
        let results = [];
        scoredItems.forEach(si => { results = [...results, ...foodLibrary[si.itemKey]]; });
        if (results.length < 3) results = [...results, ...foodLibrary.generic];

        const uniqueResults = [...new Set(results)].slice(0, 12);
        res.json(uniqueResults);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Image search failed' });
    }
};
