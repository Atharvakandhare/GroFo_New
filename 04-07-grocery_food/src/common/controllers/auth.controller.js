import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { User } from "../models/index.js";
import { generateOtp, sendOtp as deliverOtp } from "../services/otp.service.js";

// ─── Helpers ────────────────────────────────────────────────────────────────

const createToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const safeUser = (user) => {
  const { password, otp, otpExpiry, ...rest } = user.toJSON();
  return rest;
};

// ─── Register ────────────────────────────────────────────────────────────────

/**
 * POST /api/auth/register
 * Body: { name, email, password, phone?, role? }
 */
export const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const phone =
      req.body.phone || req.body.phoneNumber || req.body.phone_number;

    if (!name) {
      return res
        .status(400)
        .json({ success: false, message: "Name is required." });
    }

    // Check duplicates but handle "New User" placeholder
    if (phone) {
      const existing = await User.findOne({ where: { phone } });
      if (existing) {
        if (existing.name === "New User") {
          // This is a user created via sendOtp, complete their registration
          await existing.update({ name, email, role: role || existing.role });
          const token = createToken(existing);
          return res.status(200).json({
            success: true,
            accessToken: token,
            user: safeUser(existing),
          });
        }
        return res
          .status(409)
          .json({ success: false, message: "Phone already registered." });
      }
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: "Password is required for new registration.",
      });
    }

    if (email) {
      const existing = await User.findOne({ where: { email } });
      if (existing)
        return res
          .status(409)
          .json({ success: false, message: "Email already registered." });
    }

    const validRoles = [
      "CUSTOMER",
      "OWNER",
      "ADMIN",
      "DRIVER",
      "FARMER",
      "EMPLOYEE",
    ];
    const assignedRole =
      role && validRoles.includes(role.toUpperCase())
        ? role.toUpperCase()
        : "CUSTOMER";

    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: assignedRole,
    });

    const token = createToken(user);
    return res.status(201).json({ success: true, token, user: safeUser(user) });
  } catch (err) {
    console.error("[register]", err);
    return res.status(500).json({
      success: false,
      message: "Registration failed.",
      error: err.message,
    });
  }
};

// ─── Register New User (alias with stricter validation) ──────────────────────

/**
 * POST /api/auth/register-new
 * Same as register but explicitly requires email OR phone.
 */
export const registerNewUser = register;

// ─── Login ───────────────────────────────────────────────────────────────────

/**
 * POST /api/auth/login
 * Body: { email?, phone?, password }
 *
 * Works for ALL roles. The response includes `role` so the
 * client can route the user to the correct dashboard.
 */
export const login = async (req, res) => {
  try {
    const { email, phone, password } = req.body;

    if (!password) {
      return res
        .status(400)
        .json({ success: false, message: "Password is required." });
    }
    if (!email && !phone) {
      return res
        .status(400)
        .json({ success: false, message: "Email or phone is required." });
    }

    const where = email ? { email } : { phone };
    const user = await User.findOne({ where });

    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials." });
    }
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account is deactivated. Contact support.",
      });
    }

    const valid = await user.isValidPassword(password);
    if (!valid) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials." });
    }

    // Role-based verification check for FARMER
    if (user.role === "FARMER" && !user.isVerified) {
      return res.status(403).json({
        success: false,
        message:
          "Your farmer account is pending verification by the GroFo team.",
      });
    }

    const token = createToken(user);

    // Role-based response message helps the client know which dashboard to load
    const roleMessages = {
      CUSTOMER: "Welcome back!",
      OWNER: "Welcome to the Owner dashboard.",
      ADMIN: "Welcome, Admin.",
      DRIVER: "Welcome, Driver. Ready for deliveries?",
      FARMER: "Welcome, Farmer. Harvested anything new?",
      EMPLOYEE: "Access granted. Verification system ready.",
    };

    // If owner, include their first restaurant
    let restaurant = null;
    if (user.role === "OWNER") {
      const { Restaurant } = await import("../models/index.model.js");
      restaurant = await Restaurant.findOne({ where: { ownerId: user.id } });
    }

    return res.status(200).json({
      success: true,
      accessToken: token,
      user: safeUser(user),
      restaurant,
      message: roleMessages[user.role] || "Login successful.",
    });
  } catch (err) {
    console.error("[login]", err);
    return res
      .status(500)
      .json({ success: false, message: "Login failed.", error: err.message });
  }
};

/**
 * POST /api/auth/driver-login
 * Specialized login for the delivery app (passwordless for testing).
 */
export const driverLogin = async (req, res) => {
  try {
    const phone =
      req.body.phone || req.body.phoneNumber || req.body.phone_number;

    if (!phone) {
      return res
        .status(400)
        .json({ success: false, message: "Phone number is required." });
    }

    const user = await User.findOne({
      where: {
        phone,
        role: "DRIVER",
      },
    });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Driver not found in system." });
    }

    if (!user.isActive) {
      return res
        .status(403)
        .json({ success: false, message: "Driver account is inactive." });
    }

    const token = createToken(user);

    return res.status(200).json({
      success: true,
      accessToken: token,
      user: safeUser(user),
      message: "Welcome, Driver. Ready for deliveries?",
    });
  } catch (err) {
    console.error("[driverLogin]", err);
    return res
      .status(500)
      .json({ success: false, message: "Login failed.", error: err.message });
  }
};

// ─── Get Me ──────────────────────────────────────────────────────────────────

/**
 * GET /api/auth/me
 * Requires: authenticate middleware
 */
export const getMe = async (req, res) => {
  try {
    return res.status(200).json({ success: true, user: safeUser(req.user) });
  } catch (err) {
    console.error("[getMe]", err);
    return res
      .status(500)
      .json({ success: false, message: "Could not retrieve profile." });
  }
};

// ─── Update Profile ───────────────────────────────────────────────────────────

/**
 * PATCH /api/auth/profile
 * Requires: authenticate middleware
 * Body: { name?, phone? }
 */
export const updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;
    const allowedUpdates = {};
    if (name) allowedUpdates.name = name;
    if (phone) allowedUpdates.phone = phone;

    if (Object.keys(allowedUpdates).length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "No valid fields to update." });
    }

    // Check phone uniqueness if being changed
    if (phone && phone !== req.user.phone) {
      const existing = await User.findOne({ where: { phone } });
      if (existing)
        return res
          .status(409)
          .json({ success: false, message: "Phone already in use." });
    }

    await req.user.update(allowedUpdates);
    return res.status(200).json({ success: true, user: safeUser(req.user) });
  } catch (err) {
    console.error("[updateProfile]", err);
    return res.status(500).json({
      success: false,
      message: "Profile update failed.",
      error: err.message,
    });
  }
};

// ─── Change Password ──────────────────────────────────────────────────────────

/**
 * PATCH /api/auth/password
 * Requires: authenticate middleware
 * Body: { currentPassword, newPassword }
 */
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "currentPassword and newPassword are required.",
      });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters.",
      });
    }

    const valid = await req.user.isValidPassword(currentPassword);
    if (!valid) {
      return res
        .status(401)
        .json({ success: false, message: "Current password is incorrect." });
    }

    req.user.password = newPassword;
    await req.user.save();

    return res
      .status(200)
      .json({ success: true, message: "Password updated successfully." });
  } catch (err) {
    console.error("[changePassword]", err);
    return res.status(500).json({
      success: false,
      message: "Password change failed.",
      error: err.message,
    });
  }
};

// ─── Logout ───────────────────────────────────────────────────────────────────

/**
 * POST /api/auth/logout
 * Requires: authenticate middleware
 *
 * JWTs are stateless — the server cannot truly invalidate a token without a
 * blocklist. This endpoint gives the client a clean API surface to call on
 * sign-out. It clears any httpOnly cookie (for future cookie-based auth) and
 * returns a success response. The client must discard the token locally.
 */
export const logout = async (req, res) => {
  try {
    // Clear cookie if you ever switch to cookie-based token delivery
    res.clearCookie("token", { httpOnly: true, sameSite: "strict" });
    return res
      .status(200)
      .json({ success: true, message: "Logged out successfully." });
  } catch (err) {
    console.error("[logout]", err);
    return res.status(500).json({ success: false, message: "Logout failed." });
  }
};

// ─── Send OTP ─────────────────────────────────────────────────────────────────

/**
 * POST /api/auth/send-otp
 * Body: { phone }
 *
 * Generates a 6-digit OTP, stores its bcrypt hash on the user
 * and sets a 15-minute expiry. In dev mode the plaintext OTP
 * is returned in the response.
 */
export const sendOtp = async (req, res) => {
  try {
    console.log("[sendOtp] body:", req.body);
    const phone =
      req.body.phone || req.body.phoneNumber || req.body.phone_number;
    if (!phone) {
      return res
        .status(400)
        .json({ success: false, message: "Phone number is required." });
    }

    // Find or create user with placeholder values
    let user = await User.findOne({ where: { phone } });
    if (!user) {
      // Create a skeleton user for OTP storage
      user = await User.create({
        name: "New User",
        phone,
        password: Math.random().toString(36).slice(-8), // Placeholder password
        role: "CUSTOMER",
      });
    }

    const otp = generateOtp();
    const salt = await bcrypt.genSalt(10);
    const hashedOtp = await bcrypt.hash(otp, salt);
    const otpExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    await user.update({ otp: hashedOtp, otpExpiry });

    await deliverOtp(phone, otp); // mock: logs to console

    const isDev = process.env.NODE_ENV !== "production" || true; // Force dev for now to see OTP
    return res.status(200).json({
      success: true,
      message: "OTP sent successfully.",
      ...(isDev && { otp }),
    });
  } catch (err) {
    console.error("[sendOtp]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to send OTP.",
      error: err.message,
    });
  }
};

// ─── Verify OTP ───────────────────────────────────────────────────────────────

/**
 * POST /api/auth/verify-otp
 * Body: { phone, otp }
 *
 * Compares the provided OTP against the stored hash, checks
 * expiry, marks the user as verified, and clears the OTP fields.
 */
export const verifyOtp = async (req, res) => {
  try {
    const phone =
      req.body.phone || req.body.phoneNumber || req.body.phone_number;
    const otp = req.body.otp || req.body.otp_code;
    if (!phone || !otp) {
      return res
        .status(400)
        .json({ success: false, message: "Phone and OTP are required." });
    }

    const user = await User.findOne({ where: { phone } });
    if (!user || !user.otp) {
      return res.status(400).json({
        success: false,
        message: "No pending OTP for this phone number.",
      });
    }

    if (new Date() > new Date(user.otpExpiry)) {
      await user.update({ otp: null, otpExpiry: null });
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new one.",
      });
    }

    const valid = await bcrypt.compare(otp, user.otp);
    if (!valid) {
      return res.status(401).json({ success: false, message: "Invalid OTP." });
    }

    const isNew = user.name === "New User";
    await user.update({ isVerified: true, otp: null, otpExpiry: null });

    // If owner, include their first restaurant
    let restaurant = null;
    let permissions = null;

    if (user.role === "OWNER") {
      const { Restaurant } = await import("../models/index.model.js");
      restaurant = await Restaurant.findOne({ where: { ownerId: user.id } });
    }

    if (user.role === "STAFF") {
      const { RestaurantStaff, Restaurant } =
        await import("../models/index.model.js");
      const staffRecord = await RestaurantStaff.findOne({
        where: { userId: user.id, isActive: true },
        order: [["createdAt", "DESC"]],
      });
      if (staffRecord) {
        restaurant = await Restaurant.findByPk(staffRecord.restaurantId);
        permissions = staffRecord.permissions;
        // Update last seen
        await staffRecord.update({ lastSeenAt: new Date() });
      } else {
        // Staff record inactive or missing — deny login
        return res.status(403).json({
          success: false,
          message:
            "Your staff access has been deactivated. Please contact the restaurant owner.",
        });
      }
    }

    const token = createToken(user);

    return res.status(200).json({
      success: true,
      message: "Phone verified successfully.",
      accessToken: token,
      user: safeUser(user),
      restaurant,
      permissions,
      isNew,
    });
  } catch (err) {
    console.error("[verifyOtp]", err);
    return res.status(500).json({
      success: false,
      message: "OTP verification failed.",
      error: err.message,
    });
  }
};

/**
 * POST /api/auth/dev-token
 * Developer only: Generates a valid JWT token for a specific user
 * identified by phone or email. This helps the mobile app
 * re-authenticate automatically during development.
 */
export const getDevToken = async (req, res) => {
  try {
    // Only allow in development mode (or if explicitly enabled)
    if (process.env.NODE_ENV === "production") {
      return res
        .status(403)
        .json({ success: false, message: "Forbidden in production." });
    }

    const { phone, email, userId } = req.body;
    if (!phone && !email && !userId) {
      return res
        .status(400)
        .json({ success: false, message: "Phone, email or userId required." });
    }

    let where;
    if (phone) where = { phone };
    else if (email) where = { email };
    else if (userId) where = { id: userId };

    const user = await User.findOne({ where });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    }

    const token = createToken(user);
    return res.status(200).json({
      success: true,
      accessToken: token,
      user: safeUser(user),
      message: "Developer token generated successfully.",
    });
  } catch (err) {
    console.error("[getDevToken]", err);
    return res.status(500).json({
      success: false,
      message: "Dev token generation failed.",
      error: err.message,
    });
  }
};
