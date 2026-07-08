
import { User, DriverProfile } from '../src/models/index.model.js';

async function listDriversWithProfiles() {
  try {
    const drivers = await User.findAll({
      where: { role: 'DRIVER' },
      include: [{ model: DriverProfile, as: 'driverProfile' }]
    });

    console.log('--- Drivers and Profiles ---');
    drivers.forEach(driver => {
      console.log(`Name: ${driver.name}`);
      console.log(`Phone: ${driver.phone || 'No phone number'}`);
      if (driver.driverProfile) {
        console.log(`Vehicle Type: ${driver.driverProfile.vehicleType}`);
        console.log(`Vehicle Number: ${driver.driverProfile.vehicleNumber}`);
      } else {
        console.log('No profile found');
      }
      console.log('---');
    });
    process.exit(0);
  } catch (error) {
    console.error('Error fetching drivers:', error);
    process.exit(1);
  }
}

listDriversWithProfiles();
