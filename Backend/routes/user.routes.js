const express    = require("express");
const router     = express.Router();
const wrapAsync  = require("../utils/wrapAsync");
const { protect, adminOnly } = require("../middleware/auth");
const {
  getAllUsers,
  getUserById,
  deleteUser,
  updateUserStatus,
  updateUserRole,
  updateMyProfile,
  getMapQuota,
  consumeMapQuota,
} = require("../controllers/user.controller");

// authenticated self-service profile & map quota routes (MUST be before /:id)
router.patch("/me",               protect, wrapAsync(updateMyProfile));
router.get("/map-quota",          protect, wrapAsync(getMapQuota));
router.post("/map-quota/consume", protect, wrapAsync(consumeMapQuota));

// admin routes
router.get("/",                protect, adminOnly, wrapAsync(getAllUsers));
router.get("/:id",             protect, adminOnly, wrapAsync(getUserById));
router.delete("/:id",          protect, adminOnly, wrapAsync(deleteUser));
router.patch("/:id/status",    protect, adminOnly, wrapAsync(updateUserStatus));
router.patch("/:id/role",      protect, adminOnly, wrapAsync(updateUserRole));

module.exports = router;
