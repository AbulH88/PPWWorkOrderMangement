const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const {
  MODULE_KEYS,
  getDefaultModulesByRole,
} = require("../utils/moduleAccess");

const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ["admin", "worker"],
    default: "worker",
  },
  customRole: {
    type: String,
    trim: true,
    default: "",
  },
  moduleAccess: {
    type: [String],
    enum: MODULE_KEYS,
    default: function () {
      return getDefaultModulesByRole(this.role);
    },
  },
  name: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Hash password before saving
UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    next();
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
UserSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", UserSchema);
