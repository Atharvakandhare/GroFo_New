const { Op } = require('sequelize');

let isRunning = false;

/**
 * Service to handle automatic reactivation of dishes whose unavailability window has expired,
 * and management of recurring availability schedules (DAILY/WEEKLY),
 * and synchronization with Global Timeline Slot schedules.
 */
const availabilityService = {
    /**
     * Checks all dishes for availability updates based on manual timers, recurring schedules, and global slots.
     */
    checkAndReactivateDishes: async () => {
        if (isRunning) return;
        isRunning = true;

        try {
            // Late require to avoid circular dependency and hang during startup
            const { Dish, DishSchedule } = require('../models');
            const { checkDishAvailability } = require('../utils/dishUtils');
            
            const now = new Date();

            // 1. Handle One-Off Timers (Manual Toggles with "Back at" times)
            const [timerAffectedCount] = await Dish.update(
                { isAvailable: true, availableAt: null },
                { where: { isAvailable: false, availableAt: { [Op.lte]: now } } }
            );

            if (timerAffectedCount > 0) {
                console.log(`[AVAILABILITY SERVICE] Timer Expired: Reactivated ${timerAffectedCount} dishes.`);
            }

            // 2. Handle All Scheduled Dishes (DAILY / WEEKLY / GLOBAL)
            // Fetch all active global schedules once to avoid N+1 queries
            const activeGlobalSchedules = await DishSchedule.findAll({ where: { isActive: true } });

            // Fetch all dishes that have some form of scheduling or might be in global slots
            const dishesToCheck = await Dish.findAll({
                where: {
                    [Op.or]: [
                        { schedulingType: { [Op.ne]: 'ALWAYS' } },
                        { availableAt: null } // Potential global slot candidates
                    ]
                }
            });

            for (const dish of dishesToCheck) {
                const { available: shouldBeAvailable } = checkDishAvailability(dish, activeGlobalSchedules, now);

                // If scheduled state doesn't match current state, update it
                // We only update if it was a schedule change, not a manual toggle (unless it's in a global slot)
                if (dish.isAvailable !== shouldBeAvailable) {
                    await dish.update({ isAvailable: shouldBeAvailable });
                    console.log(`[AVAILABILITY SERVICE] Sync: "${dish.name}" set to ${shouldBeAvailable ? 'AVAILABLE' : 'UNAVAILABLE'} based on schedule logic.`);
                }
            }

        } catch (error) {
            console.error('[AVAILABILITY SERVICE] Error in availability check cycle:', error);
        } finally {
            isRunning = false;
        }
    },

    /**
     * Starts the background interval for checking dish availability.
     * @param {number} intervalMs - Frequency of checks in milliseconds (default 1 minute)
     */
    init: (intervalMs = 60000) => {
        console.log(`[AVAILABILITY SERVICE] Initialized background check every ${intervalMs / 1000}s.`);
        
        // Use setImmediate to run the first check without blocking the startup flow
        setImmediate(() => {
            availabilityService.checkAndReactivateDishes().catch(err => {
                console.error('[AVAILABILITY SERVICE] Initial check failed:', err);
            });
        });
        
        // Set up the interval
        setInterval(availabilityService.checkAndReactivateDishes, intervalMs);
    }
};

module.exports = availabilityService;
