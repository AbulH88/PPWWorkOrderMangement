const express = require("express");
const router = express.Router();
const User = require("../models/User");
const { protect, admin } = require("../middleware/auth");
const { sanitizeModules } = require("../utils/moduleAccess");

// @desc    Create a new user (admin only)
// @route   POST /api/users
router.post("/", protect, admin, async (req, res) => {
  try {
    const { name, email, password, role, customRole, moduleAccess } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required" });
    }

    const accessRole = role || "worker";
    if (!["admin", "worker"].includes(accessRole)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const createdUser = await User.create({
      name,
      email,
      password,
      role: accessRole,
      customRole: (customRole || "").trim(),
      moduleAccess: sanitizeModules(moduleAccess, accessRole),
    });

    res.status(201).json({
      _id: createdUser._id,
      name: createdUser.name,
      email: createdUser.email,
      role: createdUser.role,
      customRole: createdUser.customRole,
      moduleAccess: sanitizeModules(createdUser.moduleAccess, createdUser.role),
      createdAt: createdUser.createdAt,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to create user" });
  }
});

// @desc    Get all users (admin only)
// @route   GET /api/users
router.get("/", protect, admin, async (req, res) => {
  try {
    const users = await User.find({})
      .select("-password")
      .sort({ createdAt: -1 });
    res.json(
      users.map((user) => ({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        customRole: user.customRole,
        moduleAccess: sanitizeModules(user.moduleAccess, user.role),
        createdAt: user.createdAt,
      })),
    );
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch users" });
  }
});

// @desc    Update user role (admin only)
// @route   PATCH /api/users/:id/role
router.patch("/:id/role", protect, admin, async (req, res) => {
  try {
    const { role, customRole, moduleAccess } = req.body;

    if (!role && customRole === undefined && moduleAccess === undefined) {
      return res
        .status(400)
        .json({ message: "Role, custom role, or module access is required" });
    }

    if (role && !["admin", "worker"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isSelf = user._id.toString() === req.user._id.toString();
    const nextRole = role || user.role;

    if (isSelf && nextRole !== "admin") {
      return res
        .status(400)
        .json({ message: "You cannot remove your own admin role" });
    }

    if (user.role === "admin" && nextRole !== "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res
          .status(400)
          .json({ message: "At least one admin must remain" });
      }
    }

    if (role) {
      user.role = role;
    }

    if (customRole !== undefined) {
      user.customRole = String(customRole).trim();
    }

    if (moduleAccess !== undefined) {
      user.moduleAccess = sanitizeModules(moduleAccess, user.role);
    }

    if (
      isSelf &&
      user.role === "admin" &&
      !sanitizeModules(user.moduleAccess, user.role).includes("users")
    ) {
      return res
        .status(400)
        .json({ message: "Your account must keep access to User Management" });
    }

    await user.save();

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      customRole: user.customRole,
      moduleAccess: sanitizeModules(user.moduleAccess, user.role),
      createdAt: user.createdAt,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to update user role" });
  }
});

// @desc    Delete user (admin only)
// @route   DELETE /api/users/:id
router.delete("/:id", protect, admin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isSelf = user._id.toString() === req.user._id.toString();
    if (isSelf) {
      return res
        .status(400)
        .json({ message: "You cannot delete your own account" });
    }

    if (user.role === "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res
          .status(400)
          .json({ message: "At least one admin must remain" });
      }
    }

    await user.deleteOne();
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete user" });
  }
});

module.exports = router;
