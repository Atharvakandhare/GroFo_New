import { Restaurant } from '../../src/models/index.model.js';

async function checkImages() {
    const restaurants = await Restaurant.findAll({ attributes: ['name', 'coverImageUrl'] });
    console.log(JSON.stringify(restaurants, null, 2));
    process.exit(0);
}

checkImages();
