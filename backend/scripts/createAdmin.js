import argon2 from "argon2";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import Admin from "../src/models/Admin.js";
import connectDB from "../src/config/db.js";
import mongoose from "mongoose";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const allowedRoles = new Set(["owner", "admin", "editor"]);

async function createAdmin() {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const role = process.env.ADMIN_ROLE;

  if (
    !name ||
    name.length > 120 ||
    !email ||
    email.length > 254 ||
    !emailPattern.test(email) ||
    typeof password !== "string" ||
    password.length < 14 ||
    password.length > 1024 ||
    !allowedRoles.has(role)
  ) {
    throw new Error("Required admin provisioning inputs are invalid.");
  }

  await connectDB();
  if (await Admin.exists({ email })) {
    throw new Error("An account already exists for the configured email.");
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });
  await Admin.create({
    name,
    email,
    passwordHash,
    role,
    accountStatus: "active",
  });
  console.info("Admin account provisioned.");
}

try {
  await createAdmin();
} catch {
  console.error(
    "Admin provisioning failed. Check required inputs and database availability.",
  );
  process.exitCode = 1;
} finally {
  try {
    await mongoose.disconnect();
  } catch {
    console.error("Could not close the MongoDB connection cleanly.");
    process.exitCode = 1;
  }
}
