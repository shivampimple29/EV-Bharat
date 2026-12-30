const crypto       = require("crypto");
const axios        = require("axios");
const User         = require("../models/user.model");
const bcrypt       = require("bcryptjs");
const jwt          = require("jsonwebtoken");
const ExpressError = require("../utils/expressError");
const { sendPasswordResetEmail } = require("../utils/mailer");

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is required.");
  }
  return secret;
};
const JWT_EXPIRES = "7d";
const FRONTEND_URL = process.env.FRONTEND_URL || "https://ev-bharat-mu.vercel.app";

const generateToken = (user) => jwt.sign(
  { id: user._id, email: user.email, role: user.role, status: user.status },
  getJwtSecret(),
  { expiresIn: JWT_EXPIRES }
);

const serializeUser = (user) => ({
  id:           user._id,
  name:         user.name,
  email:        user.email,
  phoneNumber:  user.phoneNumber || "",
  profileImage: user.profileImage,
  role:         user.role,
  status:       user.status,
  authProvider: user.authProvider || "local",
});

// ── REGISTER ──
module.exports.register = async (req, res) => {
  const { name, email, password, phoneNumber, role } = req.body;
  const normalizedEmail = String(email || "").trim().toLowerCase();

  if (!name?.trim() || !normalizedEmail || !password || !phoneNumber?.trim()) {
    throw new ExpressError(400, "Please fill all required fields.");
  }
  if (password.length < 6) {
    throw new ExpressError(400, "Password must be at least 6 characters.");
  }

  const emailExists = await User.findOne({ email: normalizedEmail });
  if (emailExists) throw new ExpressError(400, "Email already registered.");

  const phoneExists = await User.findOne({ phoneNumber: phoneNumber.trim() });
  if (phoneExists) throw new ExpressError(400, "Phone number already registered.");

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    name:         name.trim(),
    email:        normalizedEmail,
    password:     hashedPassword,
    phoneNumber:  phoneNumber.trim(),
    authProvider: "local",
    role:         role === "station_owner" ? "station_owner" : "user",
  });

  const token = generateToken(user);

  res.status(201).json({
    message: "Account created successfully.",
    token,
    user: serializeUser(user),
  });
};

// ── LOGIN ──
module.exports.login = async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || "").trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) throw new ExpressError(401, "Invalid email or password.");

  if (user.status === "banned")    throw new ExpressError(403, "Your account has been banned.");
  if (user.status === "suspended") throw new ExpressError(403, "Your account is suspended.");

  if (!user.password) {
    throw new ExpressError(400, "This account uses Google Sign-In. Please continue with Google.");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) throw new ExpressError(401, "Invalid email or password.");

  const token = generateToken(user);

  res.status(200).json({
    message: "Login successful.",
    token,
    user: serializeUser(user),
  });
};

// ── GOOGLE SIGN-IN / SIGN-UP (Server-verified via Google OAuth endpoints) ──
module.exports.googleAuth = async (req, res) => {
  const { credential, accessToken, role } = req.body;

  if (!credential && !accessToken) {
    throw new ExpressError(400, "Google authentication token is required.");
  }

  let profile = null;
  const expectedClientId = process.env.GOOGLE_CLIENT_ID || "";

  try {
    if (credential) {
      const { data } = await axios.get("https://oauth2.googleapis.com/tokeninfo", {
        params: { id_token: credential },
        timeout: 10000,
      });
      if (expectedClientId && data.aud !== expectedClientId) {
        throw new ExpressError(401, "Google token audience mismatch.");
      }
      if (String(data.email_verified) !== "true") {
        throw new ExpressError(401, "Google email is not verified.");
      }
      profile = {
        googleId: data.sub,
        email:    String(data.email || "").trim().toLowerCase(),
        name:     data.name || data.email?.split("@")[0] || "EV User",
        picture:  data.picture || "",
      };
    } else {
      // Verify accessToken audience when GOOGLE_CLIENT_ID is configured
      if (expectedClientId) {
        const { data: tokenInfo } = await axios.get("https://oauth2.googleapis.com/tokeninfo", {
          params: { access_token: accessToken },
          timeout: 10000,
        });
        if (tokenInfo.aud && tokenInfo.aud !== expectedClientId) {
          throw new ExpressError(401, "Google token audience mismatch.");
        }
      }
      const { data } = await axios.get("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 10000,
      });
      if (!data.email_verified) {
        throw new ExpressError(401, "Google email is not verified.");
      }
      profile = {
        googleId: data.sub,
        email:    String(data.email || "").trim().toLowerCase(),
        name:     data.name || data.email?.split("@")[0] || "EV User",
        picture:  data.picture || "",
      };
    }
  } catch (err) {
    if (err instanceof ExpressError) throw err;
    throw new ExpressError(401, "Invalid or expired Google session. Please try again.");
  }

  if (!profile?.email) {
    throw new ExpressError(401, "Could not retrieve email from Google account.");
  }

  let user = await User.findOne({ email: profile.email });

  if (user) {
    if (user.status === "banned")    throw new ExpressError(403, "Your account has been banned.");
    if (user.status === "suspended") throw new ExpressError(403, "Your account is suspended.");

    let changed = false;
    if (!user.googleId && profile.googleId) {
      user.googleId = profile.googleId;
      changed = true;
    }
    if (
      profile.picture &&
      (!user.profileImage || user.profileImage.includes("pravatar.cc"))
    ) {
      user.profileImage = profile.picture;
      changed = true;
    }
    if (changed) await user.save();
  } else {
    user = await User.create({
      name:         profile.name,
      email:        profile.email,
      googleId:     profile.googleId,
      profileImage: profile.picture || "https://i.pravatar.cc/300",
      authProvider: "google",
      role:         role === "station_owner" ? "station_owner" : "user",
    });
  }

  const token = generateToken(user);

  res.status(200).json({
    message: "Google sign-in successful.",
    token,
    user: serializeUser(user),
  });
};

// ── FORGOT PASSWORD (SHA-256 hashed 15-min reset token) ──
module.exports.forgotPassword = async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!email) {
    throw new ExpressError(400, "Please enter your registered email address.");
  }

  const genericOk = {
    success: true,
    message: "If an account exists with that email, a password reset link has been sent.",
  };

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(200).json(genericOk);
  }

  if (user.status === "banned") {
    return res.status(200).json(genericOk);
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  user.resetPasswordToken = tokenHash;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  const origin = req.headers.origin;
  const allowedOrigins = [
    "http://localhost:5173",
    "https://ev-bharat-mu.vercel.app",
  ];
  const baseUrl = allowedOrigins.includes(origin) ? origin : FRONTEND_URL;
  const resetUrl = `${baseUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(user.email)}`;

  try {
    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });
  } catch (mailErr) {
    // Log safe diagnostics only — never API keys, tokens, or resetUrl
    console.error(
      "[mail] Forgot-password send failed:",
      mailErr.statusCode || 502,
      mailErr.diagnostic || mailErr.message
    );
    // Clear token if delivery failed so dead tokens never linger
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    throw new ExpressError(
      mailErr.statusCode || 502,
      mailErr.message || "Could not send password reset email. Please try again later."
    );
  }

  res.status(200).json(genericOk);
};

// ── RESET PASSWORD ──
module.exports.resetPassword = async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const token = String(req.body?.token || "").trim();
  const password = String(req.body?.password || "");

  if (!email || !token || !password) {
    throw new ExpressError(400, "Reset token, email, and new password are required.");
  }
  if (password.length < 6) {
    throw new ExpressError(400, "Password must be at least 6 characters.");
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    email,
    resetPasswordToken: tokenHash,
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new ExpressError(400, "Reset link is invalid or has expired.");
  }

  user.password = await bcrypt.hash(password, 12);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.status(200).json({
    success: true,
    message: "Password reset successful. You can now log in.",
  });
};

// ── GET ME ──
module.exports.getMe = async (req, res) => {
  const user = await User.findById(req.user.id).select("-password -resetPasswordToken -resetPasswordExpires");
  if (!user) throw new ExpressError(404, "User not found.");
  res.status(200).json({ user });
};
