import { neon } from "@neondatabase/serverless";

export function getSql() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL belum diatur di Vercel.");
  }
  return neon(process.env.DATABASE_URL);
}

export function json(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.end(JSON.stringify(body));
}

export function methodNotAllowed(res, allowed) {
  res.setHeader("Allow", allowed.join(", "));
  return json(res, 405, { ok: false, message: "Metode tidak diizinkan." });
}

export function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try {
    return JSON.parse(req.body || "{}");
  } catch {
    return {};
  }
}

export function requireAdmin(req, res) {
  const expected = process.env.ADMIN_TOKEN;
  const supplied = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!expected || supplied.length !== expected.length || supplied !== expected) {
    json(res, 401, { ok: false, message: "Token admin salah atau belum diatur." });
    return false;
  }
  return true;
}

export function hashKey(key) {
  const secret = process.env.KEY_SECRET;
  if (!secret) throw new Error("KEY_SECRET belum diatur di Vercel.");
  return createHash("sha256").update(`${secret}:${key}`).digest("hex");
}

import { createHash, randomBytes } from "node:crypto";

export function generateKey() {
  const raw = randomBytes(16).toString("hex").toUpperCase();
  return `MARFIN-${raw.match(/.{1,8}/g).join("-")}`;
}
