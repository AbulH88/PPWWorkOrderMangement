const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const { sanitizeModules } = require("../utils/moduleAccess");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "30d" });
};

const ensureDatabaseConnected = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      message: "Database is not connected. Please start MongoDB and retry.",
    });
    return false;
  }
  return true;
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    if (!ensureDatabaseConnected(res)) {
      return;
    }

    const user = await User.findOne({ email });

    if (user && (await user.comparePassword(password))) {
      const moduleAccess = sanitizeModules(user.moduleAccess, user.role);

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        customRole: user.customRole,
        moduleAccess,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({ message: "Server error during login" });
  }
});

// @desc    Register a new user
// @route   POST /api/auth/register
router.post("/register", async (req, res) => {
  const { name, email, password, role, moduleAccess } = req.body;

  try {
    if (!ensureDatabaseConnected(res)) {
      return;
    }

    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || "worker",
      customRole: req.body.customRole || "",
      moduleAccess: sanitizeModules(moduleAccess, role || "worker"),
    });

    if (user) {
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        customRole: user.customRole,
        moduleAccess: sanitizeModules(user.moduleAccess, user.role),
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    console.error("Register error:", error.message);
    res.status(500).json({ message: "Server error during register" });
  }
});

module.exports = router;
