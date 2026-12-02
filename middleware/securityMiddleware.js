import rateLimit from "express-rate-limit";

export const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many authentication requests. Please try again in a few minutes."
    }
});

const stripDangerousKeys = (value) => {
    if (Array.isArray(value)) {
        return value.map(stripDangerousKeys);
    }
    if (value && typeof value === "object") {
        const cleaned = {};
        for (const [key, nested] of Object.entries(value)) {
            if (key.startsWith("$") || key === "__proto__" || key === "constructor" || key === "prototype") {
                continue;
            }
            cleaned[key] = stripDangerousKeys(nested);
        }
        return cleaned;
    }
    return value;
};

export const sanitizeRequest = (req, _res, next) => {
    if (req.body && typeof req.body === "object") {
        req.body = stripDangerousKeys(req.body);
    }
    next();
};
