
import { neon } from "@neondatabase/serverless";
import { createHash, randomInt } from "node:crypto";

export function getSql() {
  const url = process.env.DATABASE_URL;

  if (!url) {
    throw new Error("DATABASE_URL belum diatur di Vercel.");
  }

  return neon(url);
}

export function json(res, status, body) {
  res.status(status);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.json(body);
}

export function methodNotAllowed(res, allowed) {
  res.setHeader("Allow", allowed.join(", "));
  return json(res, 405, {
    ok: false,
    message: "Metode tidak diizinkan."
  });
}

export function readBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }

  try {
    return JSON.parse(req.body || "{}");
  } catch {
    return {};
  }
}

export function requireAdmin(req, res) {
  const expected = process.env.ADMIN_TOKEN;
  const supplied = (req.headers.authorization || "")
    .replace(/^Bearer\s+/i, "");

  if (!expected || supplied !== expected) {
    json(res, 401, {
      ok: false,
      message: "Token admin salah atau belum diatur."
    });
    return false;
  }

  return true;
}

export function hashKey(key) {
  const secret =
    process.env.KEY_SECRET ||
    process.env.TOKEN_SECRET;

  if (!secret) {
    throw new Error(
      "KEY_SECRET atau TOKEN_SECRET belum diatur di Vercel."
    );
  }

  const normalizedKey = String(key).trim();

  return createHash("sha256")
    .update(`${secret}:${normalizedKey}`)
    .digest("hex");
}

export function generateKey() {
  return String(randomInt(1000000000, 10000000000));
}
