
import fs from 'fs';
import path from 'path';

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
    'total_orders_count': 'totalOrdersCount',
    'min_order_value': 'minOrderValue',
    'avg_preparation_time_mins': 'avgPreparationTimeMins',
    'packaging_fee': 'packagingFee',
    'commission_rate': 'commissionRate',
    'license_number': 'licenseNumber',
    'fssai_license': 'fssaiLicense',
    'supports_cod': 'supportsCod',
    'supports_online_payment': 'supportsOnlinePayment',
    'order_number': 'orderNumber',
    'customer_id': 'customerId',
    'driver_id': 'driverId',
    'store_id': 'storeId',
    'restaurant_id': 'restaurantId',
    'address_id': 'addressId',
    'delivery_fee': 'deliveryFee',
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
    'rejection_reason': 'rejectionReason',
    'ready_at': 'readyAt',
    'sla_deadline': 'slaDeadline',
    'scheduled_date': 'scheduledDate',
    'scheduled_slot_id': 'scheduledSlotId',
    'delivery_drop_type': 'deliveryDropType',
    'pickup_point_id': 'pickupPointId',
    'delivery_instructions': 'deliveryInstructions',
    'first_name': 'firstName',
    'last_name': 'lastName',
    'phone_number': 'phoneNumber',
    'last_login': 'lastLogin',
    'created_at': 'createdAt',
    'updated_at': 'updatedAt'
};

function patchFiles(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            patchFiles(fullPath);
        } else if (file.endsWith('.js')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let changed = false;

            if (content.includes('underscored: true')) {
                content = content.replace(/\s+underscored:\s*true,?/g, '');
                changed = true;
            }

            for (const [oldKey, newKey] of Object.entries(mapping)) {
                const regex = new RegExp(`\\b${oldKey}\\b`, 'g');
                if (content.match(regex)) {
                    content = content.replace(regex, newKey);
                    changed = true;
                }
            }

            if (changed) {
                console.log(`Patching ${fullPath}`);
                fs.writeFileSync(fullPath, content);
            }
        }
    }
}

patchFiles(path.resolve('src'));
console.log("Full codebase patching completed.");
