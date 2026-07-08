import { DataTypes, Op } from "sequelize";
import { RestaurantAd, Restaurant } from "../../restaurants/models/index.js";

/**
 * Ad Expiry Background Service
 * Runs every hour, expires ACTIVE ads whose endDate has passed, and un-features the restaurant.
 */

const expireAds = async () => {
  try {
    const now = new Date();

    // Find all active ads that have expired
    const expiredAds = await RestaurantAd.findAll({
      where: {
        status: "ACTIVE",
        endDate: { [Op.lt]: now },
      },
    });

    if (expiredAds.length === 0) return;

    console.log(
      `[AdExpiryService] Found ${expiredAds.length} expired ad(s). Processing...`,
    );

    for (const ad of expiredAds) {
      await ad.update({ status: "EXPIRED" });

      // Check if this restaurant has any other ACTIVE ads before un-featuring
      const otherActiveAds = await RestaurantAd.count({
        where: {
          restaurantId: ad.restaurantId,
          status: "ACTIVE",
          id: { [Op.ne]: ad.id },
        },
      });

      if (otherActiveAds === 0) {
        await Restaurant.update(
          { isFeatured: false },
          { where: { id: ad.restaurantId } },
        );
        console.log(
          `[AdExpiryService] Unfeatured restaurant ${ad.restaurantId} (ad ${ad.id} expired)`,
        );
      }
    }
  } catch (err) {
    console.error("[AdExpiryService] Error during expiry check:", err.message);
  }
};

export const initAdExpiryService = () => {
  // Run immediately on startup, then every hour
  expireAds();
  setInterval(expireAds, 60 * 60 * 1000);
  console.log("✅ Ad Expiry Service initialized (runs every 1 hour)");
};
