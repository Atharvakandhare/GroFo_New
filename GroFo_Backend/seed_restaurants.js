import { Store, User } from './src/models/index.model.js';

async function seedRestaurants() {
    try {
        // Find or create an owner
        let owner = await User.findOne();
        if (!owner) {
            console.error('No users found. Please register a user first.');
            process.exit(1);
        }

        const restaurants = [
            {
                name: 'The Burger Club',
                description: 'Juicy burgers and more',
                phone: '9999999999',
                email: 'burger@club.com',
                address: '123 Burger Lane',
                city: 'Pune',
                state: 'Maharashtra',
                pincode: '411001',
                storeCategory: 'RESTAURANT',
                totalRating: 4.5,
                logo: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=500&q=80', // Burger
                isActive: true,
                isApproved: true,
                ownerId: owner.id
            },
            {
                name: 'Pasta Palace',
                description: 'Authentic Italian pasta',
                phone: '8888888888',
                email: 'pasta@palace.com',
                address: '456 Noodle Road',
                city: 'Pune',
                state: 'Maharashtra',
                pincode: '411002',
                storeCategory: 'RESTAURANT',
                totalRating: 4.2,
                logo: 'https://images.unsplash.com/photo-1473093226795-af9932fe5856?w=500&q=80', // Pasta
                isActive: true,
                isApproved: true,
                ownerId: owner.id
            }
        ];

        for (const r of restaurants) {
            const existing = await Store.findOne({ where: { name: r.name } });
            if (!existing) {
                await Store.create(r);
                console.log(`Created restaurant: ${r.name}`);
            } else {
                await existing.update({ storeCategory: 'RESTAURANT' });
                console.log(`Updated restaurant: ${r.name}`);
            }
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

seedRestaurants();
