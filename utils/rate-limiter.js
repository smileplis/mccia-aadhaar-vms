/**
 * Simple in-memory rate limiter middleware
 *
 * @param {Object} options Configuration options
 * @param {number} options.windowMs Time window in milliseconds
 * @param {number} options.max Max number of requests per window
 * @param {string} options.message Error message to return
 * @returns {Function} Express middleware
 */
function rateLimit(options) {
    const { windowMs, max, message } = options;
    const requests = new Map();

    // Cleanup interval to remove expired entries
    const cleanupInterval = setInterval(() => {
        const now = Date.now();
        for (const [ip, data] of requests.entries()) {
            if (now > data.resetTime) {
                requests.delete(ip);
            }
        }
    }, windowMs);

    // Allow process to exit even if this interval is running
    if (cleanupInterval.unref) {
        cleanupInterval.unref();
    }

    return (req, res, next) => {
        // Use X-Forwarded-For if behind proxy (like Vercel), else remoteAddress
        // Fallback to empty string if neither exists
        const ip = (req.headers && req.headers['x-forwarded-for'])
            ? req.headers['x-forwarded-for'].split(',')[0].trim()
            : (req.connection && req.connection.remoteAddress) || 'unknown';

        const now = Date.now();

        if (!requests.has(ip)) {
            requests.set(ip, { count: 1, resetTime: now + windowMs });
            return next();
        }

        const data = requests.get(ip);

        // If window has passed, reset count
        if (now > data.resetTime) {
            data.count = 1;
            data.resetTime = now + windowMs;
            return next();
        }

        // Increment count
        data.count++;

        if (data.count > max) {
             return res.status(429).json({
                error: 'Too many requests',
                message: message || 'Too many requests, please try again later.'
            });
        }

        next();
    };
}

module.exports = rateLimit;
