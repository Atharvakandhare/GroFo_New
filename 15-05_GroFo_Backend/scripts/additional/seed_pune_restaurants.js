import { sequelize, Restaurant, MenuCategory, Dish, User } from '../../src/models/index.model.js';
import { v4 as uuidv4 } from 'uuid';

async function seed() {
    try {
        console.log("🚀 Starting Pune Restaurant Seeding...");

        // 1. Get a valid ownerId
        const owner = await User.findOne({ where: { role: 'OWNER' } }) || await User.findOne();
        if (!owner) {
            console.error("❌ No user found to assign as owner. Please create a user first.");
            process.exit(1);
        }
        const ownerId = owner.id;

        const puneRestaurants = [
            {
                name: "Sinhgad Darbar",
                description: "Authentic Maharashtrian Thali and Spicy Misal",
                cuisineTypes: ["South Indian", "North Indian"],
                lat: 18.4862, lng: 73.8202,
                address: "Manik Baug, Sinhgad Road, Pune"
            },
            {
                name: "Anand Veg Treat",
                description: "Pure Veg family restaurant with variety of South Indian snacks",
                cuisineTypes: ["South Indian"],
                lat: 18.4900, lng: 73.8200,
                address: "Anand Nagar, Sinhgad Road, Pune"
            },
            {
                name: "Vadgaon Spice Hub",
                description: "Spicy North Indian and Chinese delicacies",
                cuisineTypes: ["North Indian", "Chinese"],
                lat: 18.4670, lng: 73.8180,
                address: "Vadgaon Budruk, Pune"
            },
            {
                name: "Dhayari Food Junction",
                description: "Street food and quick bites for the evening",
                cuisineTypes: ["Street Food"],
                lat: 18.4480, lng: 73.8050,
                address: "Dhayari Phata, Sinhgad Road, Pune"
            },
            {
                name: "Santosh Pure Veg",
                description: "Famous for its Pav Bhaji and Masala Dosa",
                cuisineTypes: ["South Indian", "Street Food"],
                lat: 18.4750, lng: 73.8150,
                address: "Santosh Hall, Sinhgad Road, Pune"
            },
            {
                name: "Hingane Biryani House",
                description: "Dum Biryani and Mughlai specialties",
                cuisineTypes: ["North Indian"],
                lat: 18.4950, lng: 73.8250,
                address: "Hingane Khurd, Pune"
            },
            {
                name: "Vitthalwadi Snacks Corner",
                description: "Quick snacks, Vada Pav and Chai",
                cuisineTypes: ["Street Food"],
                lat: 18.5020, lng: 73.8300,
                address: "Vitthalwadi, Pune"
            },
            {
                name: "Rajaram Riverview",
                description: "Casual dining with a view and mixed cuisines",
                cuisineTypes: ["North Indian", "Chinese"],
                lat: 18.5100, lng: 73.8350,
                address: "Near Rajaram Bridge, Pune"
            },
            {
                name: "Karve Nagar Katta",
                description: "Student favorite for affordable and tasty food",
                cuisineTypes: ["Chinese", "Street Food"],
                lat: 18.5050, lng: 73.8200,
                address: "Karve Nagar, Pune"
            },
            {
                name: "Highway Treat Warje",
                description: "Convenient stop for North Indian meals",
                cuisineTypes: ["North Indian"],
                lat: 18.4850, lng: 73.8000,
                address: "Warje, Near Highway, Pune"
            }
        ];

        for (const data of puneRestaurants) {
            const restaurant = await Restaurant.create({
                id: uuidv4(),
                ownerId,
                name: data.name,
                description: data.description,
                cuisineTypes: data.cuisineTypes,
                latitude: data.lat,
                longitude: data.lng,
                addressLine1: data.address,
                city: "Pune",
                state: "Maharashtra",
                status: "ACTIVE",
                isActive: true,
                rating: (Math.random() * 2 + 3).toFixed(1), // 3.0 to 5.0
                ratingCount: Math.floor(Math.random() * 500 + 50),
                avgPreparationTimeMins: Math.floor(Math.random() * 20 + 15),
                deliveryRadiusKm: 10
            });

            console.log(`✅ Created Restaurant: ${restaurant.name}`);

            // Add Menu Categories
            const categories = ['Main Course', 'Appetizers', 'Beverages'];
            for (let i = 0; i < categories.length; i++) {
                const category = await MenuCategory.create({
                    id: uuidv4(),
                    restaurantId: restaurant.id,
                    name: categories[i],
                    displayOrder: i
                });

                // Add Dishes to each category
                const dishNames = {
                    'Main Course': ['Special Thali', 'Paneer Butter Masala', 'Veg Biryani', 'Dal Tadka'],
                    'Appetizers': ['Veg Crispy', 'Paneer Tikka', 'Hara Bhara Kabab'],
                    'Beverages': ['Masala Chai', 'Cold Coffee', 'Fresh Lime Soda']
                };

                for (const dishName of dishNames[categories[i]]) {
                    await Dish.create({
                        id: uuidv4(),
                        restaurantId: restaurant.id,
                        categoryId: category.id,
                        name: dishName,
                        price: (Math.random() * 200 + 50).toFixed(2),
                        isVeg: true,
                        isAvailable: true,
                        description: `Delicious ${dishName} made with fresh ingredients.`
                    });
                }
            }
            console.log(`   - Added menu for ${restaurant.name}`);
        }

        console.log("✨ Seeding completed successfully!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Seeding failed:", error);
        process.exit(1);
    }
}

seed();
