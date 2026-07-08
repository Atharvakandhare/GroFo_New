import { sequelize } from '../../src/config/database.js';

async function migrate() {
    console.log("🚀 Starting comprehensive camelCase migration...");

    const [tableRows] = await sequelize.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
    `);
    const tables = tableRows.map(r => r.table_name);
    console.log(`Found ${tables.length} tables: ${tables.join(', ')}`);

    const columnMaps = {
        'created_at': 'createdAt',
        'updated_at': 'updatedAt',
        'user_id': 'userId',
        'restaurant_id': 'restaurantId',
        'store_id': 'storeId',
        'category_id': 'categoryId',
        'product_id': 'productId',
        'variant_id': 'variantId',
        'order_id': 'orderId',
        'item_id': 'itemId',
        'is_active': 'isActive',
        'is_verified': 'isVerified',
        'phone_number': 'phoneNumber',
        'otp_expiry': 'otpExpiry',
        'event_type': 'eventType',
        'customer_id': 'customerId',
        'owner_id': 'ownerId',
        'is_available': 'isAvailable',
        'is_featured': 'isFeatured',
        'image_url': 'imageUrl',
        'cover_image_url': 'coverImageUrl',
        'is_veg': 'isVeg',
        'is_egg': 'isEgg',
        'is_open': 'isOpen',
        'open_time': 'openTime',
        'close_time': 'closeTime',
        'delivery_radius_km': 'deliveryRadiusKm',
        'min_order_value': 'minOrderValue',
        'rating_count': 'ratingCount',
        'cuisine_types': 'cuisineTypes',
        'operational_hours': 'operationalHours',
        'manual_status': 'manualStatus',
        'is_accepting_orders': 'isAcceptingOrders',
        'avg_preparation_time_mins': 'avgPreparationTimeMins',
        'packaging_fee': 'packagingFee',
        'commission_rate': 'commissionRate',
        'fssai_license': 'fssaiLicense',
        'license_number': 'licenseNumber',
        'rejection_reason': 'rejectionReason',
        'address_line1': 'addressLine1',
        'address_line2': 'addressLine2',
        'is_both': 'isBoth',
        'is_veg_only': 'isVegOnly',
        'total_orders_count': 'totalOrdersCount',
        'supports_cod': 'supportsCod',
        'supports_online_payment': 'supportsOnlinePayment',
        'order_number': 'orderNumber',
        'driver_id': 'driverId',
        'address_id': 'addressId',
        'coupon_id': 'couponId',
        'dish_id': 'dishId',
        'total_amount': 'totalAmount',
        'handling_fee': 'handlingFee',
        'marginal_charges': 'marginalCharges',
        'other_charges': 'otherCharges',
        'payment_method': 'paymentMethod',
        'payment_status': 'paymentStatus',
        'delivered_at': 'deliveredAt',
        'cancelled_at': 'cancelledAt',
        'cancel_reason': 'cancelReason',
        'accepted_at': 'acceptedAt',
        'packed_at': 'packedAt',
        'rejected_at': 'rejectedAt',
        'ready_at': 'readyAt',
        'sla_deadline': 'slaDeadline',
        'scheduled_date': 'scheduledDate',
        'scheduled_slot_id': 'scheduledSlotId',
        'delivery_drop_type': 'deliveryDropType',
        'pickup_point_id': 'pickupPointId',
        'delivery_instructions': 'deliveryInstructions',
        'product_name': 'productName',
        'product_image': 'productImage',
        'variant_name': 'variantName',
        'is_approved': 'isApproved',
        'is_temporarily_closed': 'isTemporarilyClosed',
        'store_category': 'storeCategory',
        'banner_image': 'bannerImage',
        'closing_soon_minutes': 'closingSoonMinutes',
        'early_close_time': 'earlyCloseTime',
        'total_rating': 'totalRating',
        'min_order_for_free_delivery': 'minOrderForFreeDelivery',
        'delivery_methods': 'deliveryMethods',
        'delivery_radius': 'deliveryRadius',
        'temporary_close_note': 'temporaryCloseNote',
        'receiver_name': 'receiverName',
        'receiver_phone': 'receiverPhone',
    };

    for (const table of tables) {
        if (!table) continue;
        console.log(`\nChecking table: ${table}`);
        const [columns] = await sequelize.query(`
            SELECT column_name FROM information_schema.columns 
            WHERE table_name = '${table}'
        `);
        const existingColumns = columns.map(c => c.column_name);

        for (const [snake, camel] of Object.entries(columnMaps)) {
            if (snake === camel) continue; // Skip if same
            if (existingColumns.includes(snake)) {
                if (existingColumns.includes(camel)) {
                    console.log(`  - Migrating data: ${table}.${snake} -> ${table}.${camel}`);
                    await sequelize.query(`UPDATE "${table}" SET "${camel}" = "${snake}" WHERE "${camel}" IS NULL;`);
                    console.log(`  - Dropping old column: ${table}.${snake}`);
                    await sequelize.query(`ALTER TABLE "${table}" DROP COLUMN "${snake}";`);
                } else {
                    console.log(`  - Renaming column: ${table}.${snake} -> ${table}.${camel}`);
                    await sequelize.query(`ALTER TABLE "${table}" RENAME COLUMN "${snake}" TO "${camel}";`);
                }
            }
        }

        // Ensure timestamps exist
        if (!existingColumns.includes('createdAt') && !existingColumns.includes('created_at')) {
            console.log(`  - Adding missing createdAt to ${table}`);
            await sequelize.query(`ALTER TABLE "${table}" ADD COLUMN "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW();`);
        }
        if (!existingColumns.includes('updatedAt') && !existingColumns.includes('updated_at')) {
            console.log(`  - Adding missing updatedAt to ${table}`);
            await sequelize.query(`ALTER TABLE "${table}" ADD COLUMN "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW();`);
        }
    }

    console.log("\n✅ Migration complete.");
    process.exit(0);
}

migrate().catch(err => {
    console.error("❌ Migration failed:", err);
    process.exit(1);
});
