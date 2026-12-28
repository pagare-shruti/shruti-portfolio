import argon2 from "argon2";
import Admin from "../models/Admin.js";
import {
  hasOnlyQueryParameters,
  invalidQuery,
} from "../utils/publicApi.js";
import { createAdminSessionStore } from "../services/adminSessionStore.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bearerPattern = /^Bearer ([A-Za-z0-9_-]{43})$/;

function unauthorized(response) {
  response
    .status(401)
    .json({ success: false, message: "Invalid email or password." });
}

export function createAdminAuthController({
  AdminModel = Admin,
  sessionStore = createAdminSessionStore(),
} = {}) {
  async function login(request, response) {
    if (
      !hasOnlyQueryParameters(request.query, []) ||
      !request.body ||
      typeof request.body !== "object" ||
      Array.isArray(request.body) ||
      Object.keys(request.body).some(
        (key) => key !== "email" && key !== "password",
      ) ||
      typeof request.body.email !== "string" ||
      request.body.email.length > 254 ||
      typeof request.body.password !== "string" ||
      !emailPattern.test(request.body.email.trim()) ||
      request.body.email.trim().length > 254 ||
      request.body.password.length === 0 ||
      request.body.password.length > 1024
    ) {
      invalidQuery(response, "Email or password input is invalid.");
      return;
    }

    const email = request.body.email.trim().toLowerCase();
    const admin = await AdminModel.findOne({
      email,
      accountStatus: "active",
    })
      .select("+passwordHash name role accountStatus")
      .lean();

    let passwordMatches = false;
    if (admin?.passwordHash) {
      try {
        passwordMatches = await argon2.verify(
          admin.passwordHash,
          request.body.password,
        );
      } catch {
        passwordMatches = false;
      }
    }

    if (!admin || admin.accountStatus !== "active" || !passwordMatches) {
      unauthorized(response);
      return;
    }

    const session = sessionStore.issue(admin._id);
    if (!session) {
      response.status(503).json({
        success: false,
        message: "Authentication is temporarily unavailable.",
      });
      return;
    }

    const { token, expiresAt } = session;
    response.status(200).json({
      success: true,
      data: {
        accessToken: token,
        tokenType: "Bearer",
        expiresAt: new Date(expiresAt).toISOString(),
        admin: {
          id: String(admin._id),
          name: admin.name,
          role: admin.role,
        },
      },
    });
  }

  async function logout(request, response) {
    sessionStore.revoke(request.adminSession.key);
    response.status(200).json({
      success: true,
      data: { message: "Logged out." },
    });
  }

  async function requireAdmin(request, response, next) {
    const authorization = request.get("authorization") || "";
    const match = bearerPattern.exec(authorization);
    if (!match) {
      response
        .status(401)
        .json({ success: false, message: "Authentication required." });
      return;
    }

    const session = sessionStore.find(match[1]);
    if (!session) {
      response
        .status(401)
        .json({ success: false, message: "Authentication required." });
      return;
    }

    const admin = await AdminModel.findById(session.adminId)
      .select("_id role accountStatus")
      .lean();
    if (!admin || admin.accountStatus !== "active") {
      sessionStore.revoke(session.key);
      response
        .status(401)
        .json({ success: false, message: "Authentication required." });
      return;
    }

    request.admin = { id: String(admin._id), role: admin.role };
    request.adminSession = { key: session.key };
    next();
  }

  return { login, logout, requireAdmin, sessionStore };
}
