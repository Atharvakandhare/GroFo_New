import { Product, Category } from './src/models/index.model.js';
import { sequelize } from './src/config/database.js';

async function check() {
  try {
    await sequelize.authenticate();
    const products = await Product.findAll({
      include: [{ model: Category, as: 'category' }]
    });
    console.log('--- PRODUCTS & CATEGORIES CHECK ---');
    products.forEach((p, i) => {
      console.log(`P#${i+1}: Name: "${p.name}", Cat: "${p.category ? p.category.name : 'NULL'}"`);
    });
    console.log('------------------------------------');
  } catch (err) {
    console.error('ERROR:', err);
  } finally {
    process.exit();
  }
}

check();
