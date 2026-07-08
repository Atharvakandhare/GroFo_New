
import fs from 'fs';
import path from 'path';

const mapping = {
    'User': 'users',
    'Address': 'addresses',
    'Cart': 'carts',
    'CartItem': 'cart_items',
    'Order': 'orders',
    'OrderItem': 'order_items',
    'Review': 'reviews',
    'UserEvent': 'user_events',
    'UserProfile': 'user_profiles',
    'Store': 'stores',
    'Category': 'categories',
    'Product': 'products',
    'ProductVariant': 'product_variants',
    'StoreSchedule': 'store_schedules',
    'DeliverySlot': 'delivery_slots',
    'PickupPoint': 'pickup_points',
    'Restaurant': 'restaurants',
    'Dish': 'dishes',
    'MenuCategory': 'menu_categories',
    'DishVariant': 'dish_variants',
    'DishSchedule': 'dish_schedules',
    'CustomizationGroup': 'customization_groups',
    'CustomizationOption': 'customization_options',
    'DriverProfile': 'driver_profiles',
    'MenuAuditLog': 'menu_audit_logs',
    'Coupon': 'coupons',
    'CouponUsage': 'coupon_usages'
};

function addTableName(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            addTableName(fullPath);
        } else if (file.endsWith('.model.js')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            if (content.includes('tableName:')) continue;

            const modelMatch = content.match(/const\s+(\w+)\s*=\s*sequelize\.define\(['"](\w+)['"]/);
            if (modelMatch) {
                const modelName = modelMatch[2];
                const tableName = mapping[modelName];
                if (tableName) {
                    console.log(`Adding tableName: '${tableName}' to ${fullPath}`);
                    // Insert tableName before the closing object bracket of define options
                    content = content.replace(/},\s*{\s*/, `},\n  {\n  tableName: '${tableName}',\n  `);
                    // If it doesn't match above, try another pattern
                    if (!content.includes(`tableName: '${tableName}'`)) {
                        content = content.replace(/}\s*\);\s*export/m, `  tableName: '${tableName}'\n});\n\nexport`);
                    }
                    fs.writeFileSync(fullPath, content);
                }
            }
        }
    }
}

addTableName(path.resolve('src'));
console.log("TableName patching completed.");
