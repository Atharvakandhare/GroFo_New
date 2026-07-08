/**
 * Utility functions for dish management.
 */

/**
 * Gets the current day string and 24-hour time string in Asia/Kolkata (IST).
 * @param {Date} dateObj - The Date object to convert
 * @returns {Object} { currentDayStr, currentTimeStr }
 */
const getKolkataTimeStr = (dateObj) => {
    // IST is UTC + 5:30
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(dateObj.getTime() + istOffset);
    
    const h = istDate.getUTCHours().toString().padStart(2, '0');
    const m = istDate.getUTCMinutes().toString().padStart(2, '0');
    
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const currentDayStr = days[istDate.getUTCDay()];
    
    return {
        currentDayStr,
        currentTimeStr: `${h}:${m}`
    };
};

/**
 * Checks if a dish should be available based on its schedule.
 * Note: `activeGlobalSchedules` is kept for future-proofing, but not currently used here.
 * 
 * @param {Object} dish - The dish object from the database
 * @param {Array} activeGlobalSchedules - Array of global timelines (not implemented yet)
 * @param {Date} now - The current Date object
 * @returns {Object} { available: boolean }
 */
const checkDishAvailability = (dish, activeGlobalSchedules, now = new Date()) => {
    // If the dish is manually toggled (isManualMode = true), we ignore schedules
    // The availability Service handles One-Off Timers separately.
    if (dish.isManualMode) {
        return { available: dish.isAvailable };
    }

    if (dish.schedulingType === 'ALWAYS') {
        return { available: true };
    }

    const { currentDayStr, currentTimeStr } = getKolkataTimeStr(now);
    
    let config = dish.schedulingConfig;
    if (typeof config === 'string') {
        try { config = JSON.parse(config); } catch (e) { config = {}; }
    }
    if (!config || typeof config !== 'object') {
        config = {};
    }

    if (dish.schedulingType === 'DAILY') {
        const startTime = config.startTime || '09:00';
        const endTime = config.endTime || '23:00';
        
        // Handle overnight shifts (e.g. 23:00 to 02:00)
        if (startTime > endTime) {
            if (currentTimeStr >= startTime || currentTimeStr <= endTime) {
                return { available: true };
            }
        } else {
            if (currentTimeStr >= startTime && currentTimeStr <= endTime) {
                return { available: true };
            }
        }
        return { available: false };
    }

    if (dish.schedulingType === 'WEEKLY') {
        const dayConfig = config[currentDayStr];
        
        if (!dayConfig || dayConfig.isActive === false) {
            return { available: false };
        }

        const startTime = dayConfig.startTime || '09:00';
        const endTime = dayConfig.endTime || '23:00';
        
        // Handle overnight shifts
        if (startTime > endTime) {
            if (currentTimeStr >= startTime || currentTimeStr <= endTime) {
                return { available: true };
            }
        } else {
            if (currentTimeStr >= startTime && currentTimeStr <= endTime) {
                return { available: true };
            }
        }
        return { available: false };
    }

    // Fallback
    return { available: dish.isAvailable };
};

export {
    checkDishAvailability,
    getKolkataTimeStr
};
