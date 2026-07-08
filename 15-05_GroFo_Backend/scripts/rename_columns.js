import { sequelize } from '../src/config/database.js';

async function renameColumns() {
    try {
        console.log("Starting column rename...");

        const queries = [
            // Restaurants
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN cover_image_url TO "coverImageUrl";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN is_accepting_orders TO "isAcceptingOrders";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN open_time TO "openTime";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN close_time TO "closeTime";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN operational_hours TO "operationalHours";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN manual_status TO "manualStatus";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN cuisine_types TO "cuisineTypes";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN delivery_radius_km TO "deliveryRadiusKm";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN is_veg_only TO "isVegOnly";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN rating_count TO "ratingCount";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN total_orders_count TO "totalOrdersCount";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN min_order_value TO "minOrderValue";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN avg_preparation_time_mins TO "avgPreparationTimeMins";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN packaging_fee TO "packagingFee";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN commission_rate TO "commissionRate";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN license_number TO "licenseNumber";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN fssai_license TO "fssaiLicense";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN supports_cod TO "supportsCod";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN supports_online_payment TO "supportsOnlinePayment";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN created_at TO "createdAt";`,
            `ALTER TABLE IF EXISTS restaurants RENAME COLUMN updated_at TO "updatedAt";`,

            // Dishes
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN restaurant_id TO "restaurantId";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN category_id TO "categoryId";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN discounted_price TO "discountedPrice";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN image_url TO "imageUrl";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN is_veg TO "isVeg";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN is_available TO "isAvailable";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN is_recommended TO "isRecommended";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN is_featured TO "isFeatured";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN display_order TO "displayOrder";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN preparation_time_mins TO "preparationTimeMins";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN packaging_charge TO "packagingCharge";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN available_quantity TO "availableQuantity";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN half_price TO "halfPrice";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN deleted_at TO "deletedAt";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN available_at TO "availableAt";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN scheduling_type TO "schedulingType";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN scheduling_config TO "schedulingConfig";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN available_until TO "availableUntil";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN is_manual_mode TO "isManualMode";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN created_at TO "createdAt";`,
            `ALTER TABLE IF EXISTS dishes RENAME COLUMN updated_at TO "updatedAt";`,

            // Coupons
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN restaurant_id TO "restaurantId";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN discount_type TO "discountType";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN discount_value TO "discountValue";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN bogo_buy_dish_id TO "bogoBuyDishId";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN bogo_buy_quantity TO "bogoBuyQuantity";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN bogo_free_dish_id TO "bogoFreeDishId";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN bogo_free_quantity TO "bogoFreeQuantity";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN min_order_value TO "minOrderValue";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN max_discount_cap TO "maxDiscountCap";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN max_uses TO "maxUses";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN max_uses_per_user TO "maxUsesPerUser";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN used_count TO "usedCount";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN is_active TO "isActive";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN valid_from TO "validFrom";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN valid_until TO "validUntil";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN created_at TO "createdAt";`,
            `ALTER TABLE IF EXISTS coupons RENAME COLUMN updated_at TO "updatedAt";`,

            // Menu Categories
            `ALTER TABLE IF EXISTS menu_categories RENAME COLUMN image_url TO "imageUrl";`,
            `ALTER TABLE IF EXISTS menu_categories RENAME COLUMN sort_order TO "sortOrder";`,
            `ALTER TABLE IF EXISTS menu_categories RENAME COLUMN is_active TO "isActive";`,
            `ALTER TABLE IF EXISTS menu_categories RENAME COLUMN restaurant_id TO "restaurantId";`
        ];

        for (const query of queries) {
            try {
                await sequelize.query(query);
                console.log(`Executed: ${query.substring(0, 50)}...`);
            } catch (err) {
                console.warn(`Failed (maybe already renamed): ${query.substring(0, 50)}... Error: ${err.message}`);
            }
        }

        console.log("Column rename completed.");
        process.exit(0);
    } catch (error) {
        console.error("Critical error during rename:", error);
        process.exit(1);
    }
}

renameColumns();
