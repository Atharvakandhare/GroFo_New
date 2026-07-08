import { sequelize, Restaurant, Coupon } from '../../src/models/index.model.js';

async function seed() {
    try {
        console.log("Seeding coupons for Pune restaurants...");
        const puneRestaurants = await Restaurant.findAll({
            where: { city: 'Pune' },
            limit: 10,
            order: [['createdAt', 'DESC']]
        });

        for (const res of puneRestaurants) {
            // Add a FLAT 100 OFF coupon
            await Coupon.findOrCreate({
                where: { restaurantId: res.id, code: 'PUNE100' },
                defaults: {
                    description: 'Special Pune Welcome Offer - ₹100 off',
                    discountType: 'FLAT',
                    discountValue: 100,
                    minOrderValue: 400,
                    isActive: true
                }
            });

            // Add a 50% OFF coupon for some
            if (Math.random() > 0.5) {
                await Coupon.findOrCreate({
                    where: { restaurantId: res.id, code: 'PUNE50' },
                    defaults: {
                        description: 'Half Price Magic - 50% off',
                        discountType: 'PERCENTAGE',
                        discountValue: 50,
                        maxDiscountCap: 100,
                        isActive: true
                    }
                });
            }
            console.log(`Added coupons for ${res.name}`);
        }

        console.log("Seeding complete.");
        process.exit(0);
    } catch (err) {
        console.error("Seeding failed:", err);
        process.exit(1);
    }
}

seed();
