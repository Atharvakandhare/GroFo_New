export const categoryItemsMapping = {
    fruits: [
        { id: 'f1', name: 'Banana', isVeg: true, image: require('./assets/grocery_categories/fruits/fruit_banana.avif'), keywords: ['banana', 'kela'] },
        { id: 'f2', name: 'Dragonfruit', isVeg: true, image: require('./assets/grocery_categories/fruits/fruit_dragonfruit.jpg'), keywords: ['dragonfruit', 'pitaya'] },
        { id: 'f3', name: 'Grapes', isVeg: true, image: require('./assets/grocery_categories/fruits/fruit_grapes.avif'), keywords: ['grapes', 'angur'] },
        { id: 'f4', name: 'Kiwi', isVeg: true, image: require('./assets/grocery_categories/fruits/fruit_kiwi.jpg'), keywords: ['kiwi'] },
        { id: 'f5', name: 'Mango', isVeg: true, image: require('./assets/grocery_categories/fruits/fruit_mango.jpg'), keywords: ['mango', 'aam', 'mangoes'] },
        { id: 'f6', name: 'Orange', isVeg: true, image: require('./assets/grocery_categories/fruits/fruit_orange.jpg'), keywords: ['orange', 'santura'] },
        { id: 'f7', name: 'Watermelon', isVeg: true, image: require('./assets/grocery_categories/fruits/fruit_watermelon.jpg'), keywords: ['watermelon', 'tarbuz'] },
        { id: 'f8', name: 'Apples', isVeg: true, image: require('./assets/grocery_categories/fruits/Fresh_fruits_banner.png'), keywords: ['apple', 'seb', 'apples'] },
    ],
    vegetables: [
        { id: 'v1', name: 'Coriander', isVeg: true, image: require('./assets/grocery_categories/vegetables/coriander.jpg'), keywords: ['coriander', 'dhaniya', 'kothmir'] },
        { id: 'v2', name: 'Garlic', isVeg: true, image: require('./assets/grocery_categories/vegetables/garlic.jpg'), keywords: ['garlic', 'adrak', 'lasun'] },
        { id: 'v3', name: 'Green Chillies', isVeg: true, image: require('./assets/grocery_categories/vegetables/greenchillies.jpg'), keywords: ['chilli', 'mirch', 'chillies'] },
        { id: 'v4', name: 'Mint', isVeg: true, image: require('./assets/grocery_categories/vegetables/mint.jpg'), keywords: ['mint', 'pudina'] },
        { id: 'v5', name: 'Onion', isVeg: true, image: require('./assets/grocery_categories/vegetables/onion.jpg'), keywords: ['onion', 'pyaaz', 'onions'] },
        { id: 'v6', name: 'Potato', isVeg: true, image: require('./assets/grocery_categories/vegetables/potato.jpg'), keywords: ['potato', 'aaloo', 'potatoes'] },
        { id: 'v7', name: 'Tomato', isVeg: true, image: require('./assets/grocery_categories/vegetables/tomato.jpg'), keywords: ['tomato', 'tamatar', 'tomatoes'] },
        { id: 'v8', name: 'Beans', isVeg: true, image: require('./assets/grocery_categories/vegetables/vegie_beans.jpg'), keywords: ['beans', 'fali'] },
        { id: 'v9', name: 'Brinjal', isVeg: true, image: require('./assets/grocery_categories/vegetables/vegie_bringle.jpg'), keywords: ['brinjal', 'baigan', 'eggplant'] },
        { id: 'v10', name: 'Okra', isVeg: true, image: require('./assets/grocery_categories/vegetables/vegie_okra.jpg'), keywords: ['okra', 'bhindi', 'lady finger', 'ladyfinger'] },
    ],
    dairy_products: [
        { id: 'd1', name: 'Lactose Free Milk', isVeg: true, image: require('./assets/grocery_categories/dairy_products/dairy_lactosefreemilk.jpg'), keywords: ['milk', 'lactose'] },
        { id: 'd2', name: 'Milk', isVeg: true, image: require('./assets/grocery_categories/dairy_products/dairy_milk.jpg'), keywords: ['milk', 'doodh'] },
        { id: 'd3', name: 'Paneer', isVeg: true, image: require('./assets/grocery_categories/dairy_products/dairy_paneer.jpg'), keywords: ['paneer', 'cheese'] },
        { id: 'd4', name: 'Yoghurt', isVeg: true, image: require('./assets/grocery_categories/dairy_products/dairy_yoghurt.jpg'), keywords: ['yoghurt', 'curd', 'dahi'] },
    ],
    bakery: [
        { id: 'b1', name: 'Wheat Flour', isVeg: true, image: require('./assets/grocery_categories/backery/wheat_flour.jpg'), keywords: ['flour', 'atta', 'wheat', 'grains', 'rice', 'basmati'] },
        { id: 'b2', name: 'Bread', isVeg: true, image: require('./assets/grocery_categories/backery/rice.jpg'), keywords: ['bread', 'pav'] },
    ],
    cold_beverages: [
        { id: 'cb1', name: 'Cold Drink', isVeg: true, image: require('./assets/grocery_categories/cold_beverages/cold_beverages.jpg'), keywords: ['coke', 'pepsi', 'sprite', 'fanta', 'mazza', 'cold drink', 'beverage'] },
    ],
    snacks: [
        { id: 's1', name: 'Chips', isVeg: true, image: require('./assets/grocery_categories/Snacks/snacks.jpg'), keywords: ['chips', 'kurkure', 'lays', 'snacks', 'namkeen'] },
    ],
    gifting: [
        { id: 'g1', name: 'Chocolate Box', isVeg: true, image: require('./assets/sweet_dessert_food_1772625716227.png'), keywords: ['chocolate', 'cadbury', 'ferrero'] },
        { id: 'g2', name: 'Mixed Fruit Basket', isVeg: true, image: require('./assets/grocery_categories/fruits/Fresh_fruits_banner.png'), keywords: ['basket', 'gift'] },
        { id: 'g3', name: 'Snack Hamper', isVeg: true, image: require('./assets/grocery_categories/Snacks/snacks.jpg'), keywords: ['hamper', 'combo'] },
    ]
};

export const getLocalImage = (productName, categoryName = '') => {
    if (!productName) return null;
    const lowerName = productName.toLowerCase().trim();
    const lowerCat = categoryName ? categoryName.toLowerCase().trim() : '';
    
    // 1. Check for exact or partial matches in the mapping (both directions)
    for (const cat in categoryItemsMapping) {
        const found = categoryItemsMapping[cat].find(item => {
            const itemName = item.name.toLowerCase();
            return lowerName.includes(itemName) || 
                   itemName.includes(lowerName) ||
                   (item.keywords && item.keywords.some(k => lowerName.includes(k.toLowerCase()) || k.toLowerCase().includes(lowerName)));
        });
        if (found && found.image) return found.image;
    }
    
    // 2. Fallback based on category name if provided
    if (lowerCat.includes('fruit')) return categoryItemsMapping.fruits[0].image; // Banana as default fruit
    if (lowerCat.includes('vegie') || lowerCat.includes('vegetable')) return categoryItemsMapping.vegetables[5].image; // Potato as default vegie
    if (lowerCat.includes('dairy') || lowerCat.includes('milk')) return categoryItemsMapping.dairy_products[1].image; // Milk as default dairy
    if (lowerCat.includes('bakery') || lowerCat.includes('bread')) return categoryItemsMapping.bakery[0].image; // Flour as default bakery
    if (lowerCat.includes('beverage') || lowerCat.includes('drink')) return categoryItemsMapping.cold_beverages[0].image;
    if (lowerCat.includes('snacks') || lowerCat.includes('chips')) return categoryItemsMapping.snacks[0].image;
    if (lowerCat.includes('gift') || lowerCat.includes('gifting')) return require('./assets/gifting_banner.png');
    if (lowerCat.includes('happy meal')) return require('./assets/happy_meal_banner.png');
    
    // 3. Specific keyword matching if category didn't help
    if (lowerName.includes('basmati') || lowerName.includes('rice') || lowerName.includes('flour') || lowerName.includes('atta')) return require('./assets/bag_of_groceries.png');
    if (lowerName.includes('lady') || lowerName.includes('finger') || lowerName.includes('okra')) return categoryItemsMapping.vegetables[9].image;
    if (lowerName.includes('milk')) return categoryItemsMapping.dairy_products[1].image;
    if (lowerName.includes('apple')) return categoryItemsMapping.fruits[7].image;
    if (lowerName.includes('chocolate') || lowerName.includes('biscuit') || lowerName.includes('cookie')) return require('./assets/gifting_banner.png');

    // 4. Ultimate fallback - general grocery bag if unmapped
    return require('./assets/bag_of_groceries.png');
};
