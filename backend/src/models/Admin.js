import mongoose from "mongoose";

const { Schema } = mongoose;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const argon2idHashPattern =
  /^\$argon2id\$v=\d+\$m=\d+,t=\d+,p=\d+\$[A-Za-z0-9+/]+={0,2}\$[A-Za-z0-9+/]+={0,2}$/;

const adminSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: emailPattern,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      match: argon2idHashPattern,
    },
    role: {
      type: String,
      required: true,
      enum: ["owner", "admin", "editor"],
    },
    accountStatus: {
      type: String,
      enum: ["pending", "active", "disabled"],
      default: "pending",
    },
  },
  {
    timestamps: true,
    collection: "admins",
    toJSON: {
      transform(_document, result) {
        delete result.passwordHash;
        return result;
      },
    },
    toObject: {
      transform(_document, result) {
        delete result.passwordHash;
        return result;
      },
    },
  },
);

adminSchema.index(
  { email: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);
adminSchema.index({ accountStatus: 1, role: 1 });

const Admin = mongoose.models.Admin || mongoose.model("Admin", adminSchema);

export default Admin;
