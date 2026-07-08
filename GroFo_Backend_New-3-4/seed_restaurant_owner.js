import { User, Store } from './src/models/index.model.js';
import { sequelize } from './src/config/database.js';
import dotenv from 'dotenv';
dotenv.config();

async function seedRestaurantOwner() {
  try {
    await sequelize.authenticate();
    console.log('✅ Connected to database.');

    const ownerEmail = 'arjun.restaurant@example.com';
    const ownerPassword = 'password123';

    // 1. Find or Create Owner User
    let owner = await User.findOne({ where: { email: ownerEmail } });

    if (!owner) {
      console.log('🛠 Creating restaurant owner user...');
      owner = await User.create({
        name: 'Arjun Sharma',
        email: ownerEmail,
        password: ownerPassword,
        role: 'OWNER',
        isActive: true,
        isVerified: true,
        phone: '9876543211'
      });
    } else {
      console.log('ℹ️ Owner user already exists. Updating password...');
      owner.password = ownerPassword;
      await owner.save();
    }

    // 2. Find or Create Restaurant Store
    let store = await Store.findOne({ where: { ownerId: owner.id } });
    
    if (!store) {
      console.log('🍽 Creating restaurant profile...');
      store = await Store.create({
        ownerId: owner.id,
        name: 'The Spice Garden',
        description: 'Authentic North Indian and Mughlai cuisine with a modern twist.',
        phone: '022-26453789',
        email: 'orders@spicegarden.com',
        address: 'Level 2, Phoenix Marketcity, Kurla West',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400070',
        storeCategory: 'RESTAURANT',
        isActive: true,
        isApproved: true
      });
    } else {
      console.log('ℹ️ Restaurant profile already exists. Updating category to RESTAURANT...');
      store.storeCategory = 'RESTAURANT';
      store.isActive = true;
      store.isApproved = true;
      await store.save();
    }

    console.log('\n✨ Restaurant Owner seeded successfully!');
    console.log('-----------------------------------');
    console.log('📧 Email:   ', ownerEmail);
    console.log('🔑 Password:', ownerPassword);
    console.log('🏪 Store:   ', store.name);
    console.log('-----------------------------------');

  } catch (error) {
    console.error('❌ Error seeding restaurant owner:', error);
  } finally {
    await sequelize.close();
  }
}

seedRestaurantOwner();
