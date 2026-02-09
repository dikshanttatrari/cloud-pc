const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "default-secret-change-me";

function authMiddleware(req, res, next) {
  // Skip auth for login route
  if (req.path === "/auth/login" || req.path === "/auth/verify") {
    return next();
  }

  const token =
    req.headers.authorization?.replace("Bearer ", "") ||
    req.query.token ||
    req.cookies?.token;

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

function generateToken() {
  return jwt.sign({ user: "admin", loginAt: Date.now() }, JWT_SECRET, {
    expiresIn: "24h",
  });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}

module.exports = { authMiddleware, generateToken, verifyToken };
