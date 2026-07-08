
import { sequelize } from '../src/config/database.js';

async function migrateAll() {
    try {
        console.log("Starting global column rename...");

        const tables = {
            users: [
                ['first_name', 'firstName'],
                ['last_name', 'lastName'],
                ['phone_number', 'phoneNumber'],
                ['is_active', 'isActive'],
                ['last_login', 'lastLogin'],
                ['created_at', 'createdAt'],
                ['updated_at', 'updatedAt']
            ],
            orders: [
                ['order_number', 'orderNumber'],
                ['customer_id', 'customerId'],
                ['driver_id', 'driverId'],
                ['store_id', 'storeId'],
                ['restaurant_id', 'restaurantId'],
                ['address_id', 'addressId'],
                ['delivery_fee', 'deliveryFee'],
                ['total_amount', 'totalAmount'],
                ['handling_fee', 'handlingFee'],
                ['marginal_charges', 'marginalCharges'],
                ['other_charges', 'otherCharges'],
                ['payment_method', 'paymentMethod'],
                ['payment_status', 'paymentStatus'],
                ['delivered_at', 'deliveredAt'],
                ['cancelled_at', 'cancelledAt'],
                ['cancel_reason', 'cancelReason'],
                ['accepted_at', 'acceptedAt'],
                ['packed_at', 'packedAt'],
                ['rejected_at', 'rejectedAt'],
                ['rejection_reason', 'rejectionReason'],
                ['ready_at', 'readyAt'],
                ['sla_deadline', 'slaDeadline'],
                ['scheduled_date', 'scheduledDate'],
                ['scheduled_slot_id', 'scheduledSlotId'],
                ['delivery_drop_type', 'deliveryDropType'],
                ['pickup_point_id', 'pickupPointId'],
                ['delivery_instructions', 'deliveryInstructions'],
                ['created_at', 'createdAt'],
                ['updated_at', 'updatedAt']
            ],
            order_items: [
                ['order_id', 'orderId'],
                ['product_id', 'productId'],
                ['dish_id', 'dishId'],
                ['unit_price', 'unitPrice'],
                ['total_price', 'totalPrice'],
                ['created_at', 'createdAt'],
                ['updated_at', 'updatedAt']
            ],
            addresses: [
                ['user_id', 'userId'],
                ['address_line_1', 'addressLine1'],
                ['address_line_2', 'addressLine2'],
                ['is_default', 'isDefault'],
                ['address_type', 'addressType'],
                ['created_at', 'createdAt'],
                ['updated_at', 'updatedAt']
            ],
            reviews: [
                ['order_id', 'orderId'],
                ['customer_id', 'customerId'],
                ['restaurant_id', 'restaurantId'],
                ['store_id', 'storeId'],
                ['created_at', 'createdAt'],
                ['updated_at', 'updatedAt']
            ],
            carts: [
                ['user_id', 'userId'],
                ['restaurant_id', 'restaurantId'],
                ['store_id', 'storeId'],
                ['created_at', 'createdAt'],
                ['updated_at', 'updatedAt']
            ],
            cart_items: [
                ['cart_id', 'cartId'],
                ['product_id', 'productId'],
                ['dish_id', 'dishId'],
                ['created_at', 'createdAt'],
                ['updated_at', 'updatedAt']
            ],
            user_profiles: [
                ['user_id', 'userId'],
                ['date_of_birth', 'dateOfBirth'],
                ['created_at', 'createdAt'],
                ['updated_at', 'updatedAt']
            ],
            stores: [
                ['owner_id', 'ownerId'],
                ['cover_image_url', 'coverImageUrl'],
                ['is_active', 'isActive'],
                ['open_time', 'openTime'],
                ['close_time', 'closeTime'],
                ['created_at', 'createdAt'],
                ['updated_at', 'updatedAt']
            ],
            products: [
                ['store_id', 'storeId'],
                ['category_id', 'categoryId'],
                ['image_url', 'imageUrl'],
                ['is_active', 'isActive'],
                ['created_at', 'createdAt'],
                ['updated_at', 'updatedAt']
            ]
        };

        for (const [table, columns] of Object.entries(tables)) {
            console.log(`Migrating table: ${table}`);
            for (const [oldCol, newCol] of columns) {
                try {
                    await sequelize.query(`ALTER TABLE "${table}" RENAME COLUMN "${oldCol}" TO "${newCol}";`);
                    console.log(`  Renamed ${oldCol} -> ${newCol}`);
                } catch (err) {
                    // console.warn(`  Skipped ${oldCol} (already renamed or doesn't exist)`);
                }
            }
        }

        console.log("Global migration completed.");
        process.exit(0);
    } catch (error) {
        console.error("Critical error:", error);
        process.exit(1);
    }
}

migrateAll();
