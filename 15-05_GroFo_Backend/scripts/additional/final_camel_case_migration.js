import { sequelize } from '../../src/config/database.js';

async function migrate() {
    console.log("🚀 Starting Comprehensive CamelCase Migration...");

    const [tableRows] = await sequelize.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
    `);
    const tables = tableRows.map(r => r.table_name);

    // Comprehensive mapping of snake_case to camelCase
    const columnMaps = {
        'delivery_address_id': 'deliveryAddressId',
        'item_total': 'itemTotal',
        'tax_amount': 'gst', // In Order model, tax_amount maps to gst
        'discount_amount': 'discount', // In Order model, discount_amount maps to discount
        'grand_total': 'grandTotal',
        'delivery_address_snapshot': 'deliveryAddressSnapshot',
        'placed_at': 'placedAt',
        'preparing_at': 'preparingAt',
        'picked_up_at': 'pickedUpAt',
        'estimated_delivery_at': 'estimatedDeliveryAt',
        'driver_assigned_at': 'driverAssignedAt',
        'cancelled_by': 'cancelledBy',
        'cancellation_reason': 'cancellationReason',
        'transaction_id': 'transactionId',
        'refund_status': 'refundStatus',
        'special_instructions': 'specialInstructions',
        'delivery_notes': 'deliveryNotes',
        'pickup_otp': 'pickupOtp',
        'driver_pickup_otp': 'driverPickupOtp',
        'customer_name': 'customerName',
        'customer_phone': 'customerPhone',
        'restaurant_name_snapshot': 'restaurantNameSnapshot',
        'payment_reference_id': 'paymentReferenceId',
        'payment_gateway': 'paymentGateway',
        'price_snapshot': 'priceSnapshot',
        'changed_by_user_id': 'changedByUserId',
        'changed_by_role': 'changedByRole',
        'discount_applied': 'discountApplied',
        'paid_at': 'paidAt',
        'gateway_order_id': 'gatewayOrderId',
        'gateway_payment_id': 'gatewayPaymentId',
        'failure_reason': 'failureReason',
        'category_frequency': 'categoryFrequency',
        'product_affinity': 'productAffinity',
        'shopping_patterns': 'shoppingPatterns',
        'co_occurrences': 'coOccurrences',
        'last_computed_at': 'lastComputedAt',
        'low_stock_threshold': 'lowStockThreshold',
        'gst_percentage': 'gstPercentage',
        'verified_by': 'verifiedBy',
        'min_order_qty': 'minOrderQty',
        'max_order_qty': 'maxOrderQty',
        'unit_quantity': 'unitQuantity',
        'hsn_code': 'hsnCode',
        'stock_unit': 'stockUnit',
        'name_normalized': 'nameNormalized',
        'synonym_text': 'synonymText',
        'day_of_week': 'dayOfWeek',
        'is_holiday': 'isHoliday',
        'holiday_note': 'holidayNote',
        'break_start': 'breakStart',
        'break_end': 'breakEnd',
        'max_orders': 'maxOrders',
        'start_time': 'startTime',
        'end_time': 'endTime',
        'restaurant_replied_at': 'restaurantRepliedAt',
        'driver_rating': 'driverRating',
        'restaurant_rating': 'restaurantRating',
        'restaurant_comment': 'restaurantComment',
        'restaurant_reply': 'restaurantReply',
        'cover_image_url': 'coverImageUrl',
        'image_url': 'imageUrl'
    };

    for (const table of tables) {
        if (!table) continue;
        const [columns] = await sequelize.query(`
            SELECT column_name FROM information_schema.columns 
            WHERE table_name = '${table}'
        `);
        const existingColumns = columns.map(c => c.column_name);

        for (const [snake, camel] of Object.entries(columnMaps)) {
            if (existingColumns.includes(snake)) {
                if (existingColumns.includes(camel)) {
                    console.log(`🔄 [${table}] Both exist. Syncing ${snake} -> ${camel}`);
                    // Copy data from snake to camel if camel is null
                    await sequelize.query(`UPDATE "${table}" SET "${camel}" = "${snake}" WHERE "${camel}" IS NULL;`);
                    console.log(`🗑️ [${table}] Dropping old column ${snake}`);
                    await sequelize.query(`ALTER TABLE "${table}" DROP COLUMN "${snake}";`);
                } else {
                    console.log(`📝 [${table}] Renaming ${snake} -> ${camel}`);
                    await sequelize.query(`ALTER TABLE "${table}" RENAME COLUMN "${snake}" TO "${camel}";`);
                }
            }
        }
    }

    console.log("\n✅ Database Migration Complete.");
    process.exit(0);
}

migrate().catch(err => {
    console.error("❌ Migration failed:", err);
    process.exit(1);
});
