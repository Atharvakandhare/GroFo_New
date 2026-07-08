import { sequelize, Restaurant, Coupon } from '../../src/models/index.model.js';

async function seed() {
    try {
        console.log("Seeding coupons...");
        const restaurants = await Restaurant.findAll({ limit: 5 });

        if (restaurants.length === 0) {
            console.log("No restaurants found to seed coupons for.");
            process.exit(0);
        }

        for (const res of restaurants) {
            // Add a FLAT 100 OFF coupon
            await Coupon.findOrCreate({
                where: { restaurantId: res.id, code: 'WELCOME100' },
                defaults: {
                    description: 'Get ₹100 off on your first order',
                    discountType: 'FLAT',
                    discountValue: 100,
                    minOrderValue: 500,
                    isActive: true
                }
            });
            console.log(`Added coupon for ${res.name}`);
        }

        console.log("Seeding complete.");
        process.exit(0);
    } catch (err) {
        console.error("Seeding failed:", err);
        process.exit(1);
    }
}

seed();
