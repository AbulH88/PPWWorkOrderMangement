const mongoose = require("mongoose");
const dotenv = require("dotenv");
const User = require("./models/User");

dotenv.config();

const shouldResetPasswords = process.argv.includes("--reset-passwords");

const upsertDefaultUser = async ({ name, email, password, role }) => {
  const existingUser = await User.findOne({ email });

  if (!existingUser) {
    await User.create({ name, email, password, role });
    console.log(`Created ${role} user: ${email}`);
    return;
  }

  if (!shouldResetPasswords) {
    console.log(`${role} user already exists: ${email}`);
    return;
  }

  existingUser.name = name;
  existingUser.role = role;
  existingUser.password = password;
  await existingUser.save();
  console.log(`Reset password for ${role} user: ${email}`);
};

const seedDatabase = async () => {
  try {
    const MONGODB_URI =
      process.env.MONGODB_URI || "mongodb://localhost:27017/ppmanagement";

    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB");

    // Clear existing users (optional - comment out if you want to keep existing users)
    // await User.deleteMany({});

    await upsertDefaultUser({
      name: "Admin User",
      email: "admin@ucqatppw.com",
      password: "Admin@123456",
      role: "admin",
    });

    await upsertDefaultUser({
      name: "Sample Worker",
      email: "worker@ucqatppw.com",
      password: "Worker@123456",
      role: "worker",
    });

    console.log("\nDefault Credentials:");
    console.log("Admin -> admin@ucqatppw.com / Admin@123456");
    console.log("Worker -> worker@ucqatppw.com / Worker@123456");
    if (shouldResetPasswords) {
      console.log("Password reset mode was enabled.");
    }

    console.log("\nDatabase seeding completed!");
    process.exit(0);
  } catch (error) {
    console.error("Error seeding database:", error.message);
    process.exit(1);
  }
};

seedDatabase();
