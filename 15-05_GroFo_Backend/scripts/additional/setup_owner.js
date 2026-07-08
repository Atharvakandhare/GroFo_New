import { User, Restaurant } from '../../src/models/index.model.js';

async function setupOwner() {
    try {
        // Create user if not exists
        const [user] = await User.findOrCreate({
            where: { phone: '9876543210' },
            defaults: {
                name: 'Restaurant Owner',
                password: 'password123',
                role: 'OWNER',
                isVerified: true
            }
        });

        console.log('User created/found:', user.id);

        // Update restaurant to link this owner
        await Restaurant.update(
            { ownerId: user.id },
            { where: { id: '3e828b02-31c1-4981-915d-f6e6fa75aa2a' } }
        );

        console.log('Restaurant updated with ownerId');
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

setupOwner();
