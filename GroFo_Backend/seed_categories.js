import { sequelize } from './src/config/database.js';
import { Category } from './src/models/index.model.js';

const slugify = (text) => text.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

const categories = [
  { name: 'Fruits & Vegetables' },
  { name: 'Dairy & Eggs' },
  { name: 'Bakery & Bread' },
  { name: 'Meat & Seafood' },
  { name: 'Pantry Staples' },
  { name: 'Beverages' },
  { name: 'Snacks & Sweets' },
  { name: 'Frozen Foods' },
  { name: 'Household Supplies' },
  { name: 'Personal Care' },
  { name: 'Baby Care' },
  { name: 'Pet Supplies' }
].map(cat => ({ ...cat, slug: slugify(cat.name) }));

const seed = async () => {
  try {
    await sequelize.authenticate();
    console.log('Connected to database.');
    
    // Create categories if they don't exist
    for (const cat of categories) {
      const [record, created] = await Category.findOrCreate({
        where: { name: cat.name },
        defaults: { ...cat, isActive: true }
      });
      if (created) {
        console.log(`Created category: ${cat.name}`);
      } else {
        console.log(`Category already exists: ${cat.name}`);
      }
    }
    
    console.log('Seeding completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

seed();
