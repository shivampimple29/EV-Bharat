const jwt        = require("jsonwebtoken");
const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is required.");
  }
  return secret;
};

const verifyTokenString = (token, res, req, next) => {
  if (!token) {
    return res.status(401).json({ message: "No token. Access denied." });
  }
  let secret;
  try {
    secret = getJwtSecret();
  } catch (err) {
    console.error("[auth]", err.message);
    return res.status(500).json({ message: "Server authentication misconfigured." });
  }
  try {
    const decoded = jwt.verify(token, secret);
    if (decoded.status === "banned")    return res.status(403).json({ message: "Account banned." });
    if (decoded.status === "suspended") return res.status(403).json({ message: "Account suspended." });
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token." });
  }
};

const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token. Access denied." });
  }
  return verifyTokenString(authHeader.split(" ")[1], res, req, next);
};

// EventSource cannot set custom Authorization headers — allow ?token= fallback strictly on SSE routes
const protectStream = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : typeof req.query.token === "string"
        ? req.query.token
        : "";
  return verifyTokenString(token, res, req, next);
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin access only." });
  next();
};

const stationOwnerOnly = (req, res, next) => {
  if (req.user.role !== "station_owner" && req.user.role !== "admin")
    return res.status(403).json({ message: "Station owner access only." });
  next();
};

module.exports = { protect, protectStream, adminOnly, stationOwnerOnly };
