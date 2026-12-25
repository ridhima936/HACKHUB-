const jwt = require("jsonwebtoken");

const optionalAuth = (req, res, next) => {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) return next();

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        // Ignore invalid tokens for optional auth.
    }
    next();
};

module.exports = optionalAuth;
