import { User } from './src/models/index.model.js';
import { sequelize } from './src/config/database.js';
import dotenv from 'dotenv';
dotenv.config();

async function seedAdmin() {
  try {
    await sequelize.authenticate();
    console.log('Connected to database.');

    const adminEmail = 'admin123@gmail.com';
    const adminPassword = 'admin@123';

    let admin = await User.findOne({ where: { email: adminEmail } });

    if (admin) {
      console.log('Admin user already exists. Updating password...');
      admin.password = adminPassword;
      await admin.save();
    } else {
      console.log('Creating default admin user...');
      admin = await User.create({
        name: 'Super Admin',
        email: adminEmail,
        password: adminPassword,
        role: 'ADMIN',
        isActive: true,
        isVerified: true
      });
    }

    console.log('Admin user seeded successfully!');
    console.log('Email:', adminEmail);
    console.log('Role:', admin.role);

  } catch (error) {
    console.error('Error seeding admin:', error);
  } finally {
    await sequelize.close();
  }
}

seedAdmin();
