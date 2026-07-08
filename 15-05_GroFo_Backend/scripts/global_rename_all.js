
import { sequelize } from '../src/config/database.js';

const mapping = {
    'image_url': 'imageUrl',
    'sort_order': 'sortOrder',
    'is_active': 'isActive',
    'is_veg': 'isVeg',
    'is_available': 'isAvailable',
    'available_at': 'availableAt',
    'available_until': 'availableUntil',
    'is_manual_mode': 'isManualMode',
    'scheduling_type': 'schedulingType',
    'scheduling_config': 'schedulingConfig',
    'is_default': 'isDefault',
    'min_selection': 'minSelection',
    'max_selection': 'maxSelection',
    'is_required': 'isRequired',
    'open_time': 'openTime',
    'close_time': 'closeTime',
    'operational_hours': 'operationalHours',
    'manual_status': 'manualStatus',
    'cuisine_types': 'cuisineTypes',
    'delivery_radius_km': 'deliveryRadiusKm',
    'is_accepting_orders': 'isAcceptingOrders',
    'is_online': 'isOnline',
    'vehicle_type': 'vehicleType',
    'current_latitude': 'currentLatitude',
    'current_longitude': 'currentLongitude',
    'rating_count': 'ratingCount',
    'discounted_price': 'discountedPrice',
    'preparation_time_mins': 'preparationTimeMins',
    'restaurant_id': 'restaurantId',
    'category_id': 'categoryId'
};

async function globalRename() {
    try {
        console.log("Starting global rename of all snake_case columns...");
        for (const [oldCol, newCol] of Object.entries(mapping)) {
            const query = `
                DO $$
                DECLARE
                    r RECORD;
                BEGIN
                    FOR r IN (SELECT table_name 
                              FROM information_schema.columns 
                              WHERE column_name = '${oldCol}'
                              AND table_schema = 'public')
                    LOOP
                        BEGIN
                            EXECUTE format('ALTER TABLE %I RENAME COLUMN %I TO %I', 
                                           r.table_name, 
                                           '${oldCol}', 
                                           '${newCol}');
                            RAISE NOTICE 'Renamed % -> % in %', '${oldCol}', '${newCol}', r.table_name;
                        EXCEPTION WHEN OTHERS THEN
                            RAISE NOTICE 'Failed to rename % in %: %', '${oldCol}', r.table_name, SQLERRM;
                        END;
                    END LOOP;
                END $$;
            `;
            await sequelize.query(query);
        }
        console.log("Global rename completed.");
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

globalRename();
