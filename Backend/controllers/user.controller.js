const User         = require("../models/user.model");
const ExpressError = require("../utils/expressError");

// ── GET ALL USERS (admin) ──
module.exports.getAllUsers = async (req, res) => {
  const { page = 1, search = "", role = "", status = "" } = req.query;

  const limit = 20;
  const skip  = (page - 1) * limit;
  const filter = {};

  if (search.trim()) {
    filter.$or = [
      { name:  { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }
  if (role.trim())   filter.role   = role;
  if (status.trim()) filter.status = status;

  const [users, total] = await Promise.all([
    User.find(filter).select("-password -resetPasswordToken -resetPasswordExpires").skip(skip).limit(limit).sort({ createdAt: -1 }),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    page:    Number(page),
    totalPages: Math.ceil(total / limit),
    total,
    users,
  });
};

// ── GET USER BY ID (admin) ──
module.exports.getUserById = async (req, res) => {
  const user = await User.findById(req.params.id).select("-password -resetPasswordToken -resetPasswordExpires");
  if (!user) throw new ExpressError(404, "User not found.");
  res.status(200).json({ success: true, user });
};

// ── DELETE USER (admin) ──
module.exports.deleteUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ExpressError(404, "User not found.");

  // Admin cannot delete themselves
  if (user._id.toString() === req.user.id) {
    throw new ExpressError(400, "You cannot delete your own account.");
  }

  await User.findByIdAndDelete(req.params.id);
  res.status(200).json({ success: true, message: "User deleted successfully." });
};

// ── UPDATE USER STATUS — suspend / ban / activate (admin) ──
module.exports.updateUserStatus = async (req, res) => {
  const { status } = req.body;

  if (!["active", "suspended", "banned"].includes(status)) {
    throw new ExpressError(400, "Invalid status value.");
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new ExpressError(404, "User not found.");

  if (user._id.toString() === req.user.id) {
    throw new ExpressError(400, "You cannot change your own status.");
  }

  user.status = status;
  await user.save();

  res.status(200).json({
    success: true,
    message: `User status updated to ${status}.`,
    user: { id: user._id, name: user.name, email: user.email, status: user.status },
  });
};

// ── UPDATE USER ROLE (admin) ──
module.exports.updateUserRole = async (req, res) => {
  const { role } = req.body;

  if (!["user", "station_owner", "admin"].includes(role)) {
    throw new ExpressError(400, "Invalid role value.");
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new ExpressError(404, "User not found.");

  if (user._id.toString() === req.user.id) {
    throw new ExpressError(400, "You cannot change your own role.");
  }

  user.role = role;
  await user.save();

  res.status(200).json({
    success: true,
    message: `User role updated to ${role}.`,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
};

// ── MAPBOX MONTHLY QUOTA HELPERS (500 users × 100/month = 50,000 cap, uniform for ALL roles) ──
const MAP_MONTHLY_LIMIT = 100;
const QUOTA_MILESTONES = [25, 50, 75, 90, 100];

const getCurrentPeriodInfo = () => {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth(); // 0-indexed
  const period = `${year}-${String(month + 1).padStart(2, "0")}`;
  const resetDate = new Date(Date.UTC(year, month + 1, 1));
  return { period, resetAt: resetDate.toISOString() };
};

const formatQuotaPayload = (quotaDoc, extra = {}) => {
  const { period, resetAt } = getCurrentPeriodInfo();
  const samePeriod = quotaDoc?.period === period;
  const limit = MAP_MONTHLY_LIMIT;
  const used = samePeriod ? Math.min(limit, Math.max(0, quotaDoc?.used || 0)) : 0;
  const remaining = Math.max(0, limit - used);
  const percent = Math.round((used / limit) * 100);
  return {
    period,
    used,
    limit,
    remaining,
    percent,
    resetAt,
    ...extra,
  };
};

// Ensure user document has a fresh counter for the current UTC month (race-safe)
const ensureCurrentPeriod = async (userId, period) => {
  await User.findOneAndUpdate(
    { _id: userId, "mapQuota.period": { $ne: period } },
    {
      $set: {
        "mapQuota.period": period,
        "mapQuota.used": 0,
        "mapQuota.limit": MAP_MONTHLY_LIMIT,
      },
    },
    { new: true },
  );
};

// ── UPDATE CURRENT USER PROFILE (self-service: name & phoneNumber ONLY) ──
module.exports.updateMyProfile = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new ExpressError(404, "User not found.");

  const hasName = req.body.name !== undefined;
  const hasPhone = req.body.phoneNumber !== undefined || req.body.phone !== undefined;

  if (!hasName && !hasPhone) {
    throw new ExpressError(400, "No profile fields provided.");
  }

  if (hasName) {
    const cleanName = String(req.body.name || "").trim();
    if (cleanName.length < 2 || cleanName.length > 80) {
      throw new ExpressError(400, "Name must be between 2 and 80 characters.");
    }
    user.name = cleanName;
  }

  if (hasPhone) {
    const rawPhone = req.body.phoneNumber !== undefined ? req.body.phoneNumber : req.body.phone;
    const cleanPhone = String(rawPhone || "").trim();

    if (!cleanPhone) {
      if (user.authProvider !== "google") {
        throw new ExpressError(400, "Phone number is required.");
      }
      user.phoneNumber = undefined;
    } else {
      if (!/^[+\d][\d\s\-()]{6,19}$/.test(cleanPhone)) {
        throw new ExpressError(400, "Please enter a valid phone number.");
      }
      const existing = await User.findOne({
        phoneNumber: cleanPhone,
        _id: { $ne: user._id },
      }).select("_id");
      if (existing) {
        throw new ExpressError(409, "Phone number is already linked to another account.");
      }
      user.phoneNumber = cleanPhone;
    }
  }

  await user.save();

  const safeUser = await User.findById(user._id).select(
    "-password -resetPasswordToken -resetPasswordExpires"
  );

  res.status(200).json({
    success: true,
    message: "Profile updated.",
    user: safeUser,
  });
};

// ── GET CURRENT USER MAP QUOTA ──
module.exports.getMapQuota = async (req, res) => {
  const { period } = getCurrentPeriodInfo();
  await ensureCurrentPeriod(req.user.id, period);

  const user = await User.findById(req.user.id).select("mapQuota");
  if (!user) throw new ExpressError(404, "User not found.");

  res.status(200).json({
    success: true,
    quota: formatQuotaPayload(user.mapQuota),
  });
};

// ── ATOMICALLY CONSUME 1 MAP TOKEN (NO ROLE EXEMPTIONS — APPLIES TO ADMIN & OWNERS TOO) ──
module.exports.consumeMapQuota = async (req, res) => {
  const { period, resetAt } = getCurrentPeriodInfo();
  await ensureCurrentPeriod(req.user.id, period);

  const updated = await User.findOneAndUpdate(
    {
      _id: req.user.id,
      "mapQuota.period": period,
      "mapQuota.used": { $lt: MAP_MONTHLY_LIMIT },
    },
    { $inc: { "mapQuota.used": 1 } },
    { new: true, select: "mapQuota" },
  );

  if (!updated) {
    return res.status(429).json({
      success: false,
      allowed: false,
      code: "MAP_QUOTA_EXCEEDED",
      message: "Monthly map limit reached (100/100). Please try again next month.",
      quota: {
        period,
        used: MAP_MONTHLY_LIMIT,
        limit: MAP_MONTHLY_LIMIT,
        remaining: 0,
        percent: 100,
        resetAt,
        milestone: null,
      },
    });
  }

  const used = updated.mapQuota?.used || 0;
  const milestone = QUOTA_MILESTONES.includes(used) ? used : null;

  res.status(200).json({
    success: true,
    allowed: true,
    quota: formatQuotaPayload(updated.mapQuota, { milestone }),
  });
};
