/**
 * Utility functions for calculating order totals and charge breakdowns.
 * 
 * Future improvements: 
 * - Fetch dynamic rates from a configuration table.
 * - Make rates store-specific or region-specific.
 */

/**
 * Calculates the detailed breakdown of charges for an order.
 * 
 * @param {number|string} subtotalAmount - The sum of all items in the cart (price * quantity)
 * @returns {Object} The calculated breakdown including all fees and the final total
 */
export const calculateOrderBreakdown = (subtotalAmount) => {
  const subtotal = parseFloat(subtotalAmount) || 0;

  // Define calculation rates and fixed charges
  // These can be adjusted based on business requirements later
  const gstRate = 0.05; // 5% GST
  const handlingFeeFixed = 5.00; // Flat handling fee
  const marginalChargeRate = 0.01; // 1% marginal charge
  const commissionRate = 0.05; // 5% commission (usually deducted from vendor, but tracked here)
  const otherChargesFixed = 0.00; // Any other fixed charges

  // Calculate delivery fee
  // Example logic: Free delivery for orders >= 500, else 40
  const deliveryFee = subtotal >= 500 ? 0 : 40;

  // Calculate individual components
  const gst = subtotal * gstRate;
  const handlingFee = handlingFeeFixed; // Could also be a percentage
  const marginalCharges = subtotal * marginalChargeRate;
  const commission = subtotal * commissionRate;
  const otherCharges = otherChargesFixed;

  // Calculate total amount (Note: commission is typically NOT added to the customer total
  // unless the platform explicitly charges the customer for it. For groceries, usually:
  // total = subtotal + gst + handlingFee + deliveryFee + marginalCharges + otherCharges)
  const totalAmount = subtotal + gst + handlingFee + deliveryFee + marginalCharges + otherCharges;

  // Return the detailed breakdown rounded to 2 decimal places
  return {
    subtotal: subtotal.toFixed(2),
    gst: gst.toFixed(2),
    handlingFee: handlingFee.toFixed(2),
    deliveryFee: deliveryFee.toFixed(2),
    marginalCharges: marginalCharges.toFixed(2),
    commission: commission.toFixed(2),
    otherCharges: otherCharges.toFixed(2),
    totalAmount: totalAmount.toFixed(2),
  };
};
