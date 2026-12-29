const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: function () {
        return this.authProvider !== "google";
      },
    },

    phoneNumber: {
      type: String,
      unique: true,
      sparse: true,
      default: undefined,
      required: function () {
        return this.authProvider !== "google";
      },
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
      default: undefined,
    },

    authProvider: {
      type: String,
      enum: ["local", "google"],
      default: "local",
    },

    resetPasswordToken: {
      type: String,
      default: undefined,
    },

    resetPasswordExpires: {
      type: Date,
      default: undefined,
    },

    profileImage: {
      type: String,
      default: "https://i.pravatar.cc/300",
    },

    role: {
      type: String,
      enum: ["user", "station_owner", "admin"],
      default: "user",
    },

    status: {
      type: String,
      enum: ["active", "suspended", "banned"],
      default: "active",
    },

    // Strict per-user monthly Mapbox load quota (uniform across all roles: user, station_owner, admin)
    mapQuota: {
      period: {
        type: String,
        default: "", // "YYYY-MM" in UTC
      },
      used: {
        type: Number,
        default: 0,
        min: 0,
      },
      limit: {
        type: Number,
        default: 100,
        min: 1,
      },
    },
  },
  { timestamps: true },
);

userSchema.pre("findOneAndDelete", async function (next) {
  const user = await this.model.findOne(this.getFilter());
  if (user) {
    const Review = require("mongoose").model("Review");
    await Review.deleteMany({ userId: user._id });
  }
  next();
});

module.exports = userSchema;
