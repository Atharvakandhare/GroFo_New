
import { User } from '../src/models/index.model.js';

async function listDrivers() {
  try {
    const drivers = await User.findAll({
      where: { role: 'DRIVER' },
      attributes: ['name', 'phone']
    });

    console.log('--- Delivery Partner Phone Numbers ---');
    if (drivers.length === 0) {
      console.log('No drivers found in the database.');
    } else {
      drivers.forEach(driver => {
        console.log(`${driver.name}: ${driver.phone || 'No phone number'}`);
      });
    }
    process.exit(0);
  } catch (error) {
    console.error('Error fetching drivers:', error);
    process.exit(1);
  }
}

listDrivers();
