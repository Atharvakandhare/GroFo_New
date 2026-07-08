
import { User, DriverProfile } from '../../src/models/index.model.js';
import { v4 as uuidv4 } from 'uuid';

async function seedDrivers() {
  try {
    const driversData = [
      { name: 'Priya Singh', phone: '9900000001', vehicleType: 'BIKE', vehicleNumber: 'MH-12-AB-1234' },
      { name: 'Amit Patel', phone: '9900000002', vehicleType: 'SCOOTER', vehicleNumber: 'MH-12-CD-5678' },
      { name: 'Suresh Kumar', phone: '9900000003', vehicleType: 'BIKE', vehicleNumber: 'MH-12-EF-9012' }
    ];

    console.log('--- Seeding Delivery Partners ---');

    for (const data of driversData) {
      let user = await User.findOne({ where: { name: data.name, role: 'DRIVER' } });

      if (user) {
        await user.update({ phone: data.phone });
        console.log(`Updated existing driver: ${data.name}`);
      } else {
        user = await User.create({
          id: uuidv4(),
          name: data.name,
          phone: data.phone,
          password: 'password123', // Default password
          role: 'DRIVER',
          isActive: true,
          isVerified: true
        });
        console.log(`Created new driver: ${data.name}`);
      }

      // Ensure profile exists
      let profile = await DriverProfile.findOne({ where: { userId: user.id } });
      if (!profile) {
        await DriverProfile.create({
          id: uuidv4(),
          userId: user.id,
          vehicleType: data.vehicleType,
          vehicleNumber: data.vehicleNumber,
          isAvailable: true,
          status: 'ACTIVE',
          currentLatitude: 18.5204, // Pune center approx
          currentLongitude: 73.8567
        });
        console.log(`Created profile for: ${data.name}`);
      } else {
        await profile.update({
          vehicleType: data.vehicleType,
          vehicleNumber: data.vehicleNumber
        });
        console.log(`Updated profile for: ${data.name}`);
      }
    }

    console.log('--- Driver Seeding Complete ---');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding drivers:', error);
    process.exit(1);
  }
}

seedDrivers();
