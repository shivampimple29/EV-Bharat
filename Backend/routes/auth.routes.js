const express   = require("express");
const router    = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const {
  register,
  login,
  googleAuth,
  forgotPassword,
  resetPassword,
  getMe,
} = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth");

router.post("/register",        wrapAsync(register));
router.post("/login",           wrapAsync(login));
router.post("/google",          wrapAsync(googleAuth));
router.post("/forgot-password", wrapAsync(forgotPassword));
router.post("/reset-password",  wrapAsync(resetPassword));
router.get("/me",               protect, wrapAsync(getMe));

module.exports = router;
