
import {
  getSql,
  json,
  methodNotAllowed,
  readBody,
  hashKey
} from "./_db.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return methodNotAllowed(res, ["POST"]);
  }

  try {
    const body = readBody(req);
    const key = body.key;

    if (
      typeof key !== "string" ||
      key.trim().length < 10 ||
      key.length > 100
    ) {
      return json(res, 400, {
        ok: false,
        valid: false,
        message: "License key tidak valid."
      });
    }

    const sql = getSql();

    const [settings] = await sql`
      SELECT maintenance FROM settings WHERE id = 1
    `;

    if (!settings) {
      return json(res, 503, {
        ok: false,
        valid: false,
        message: "Pengaturan sistem belum tersedia."
      });
    }

    if (settings.maintenance) {
      return json(res, 503, {
        ok: false,
        valid: false,
        maintenance: true,
        message: "Sistem sedang maintenance."
      });
    }

    const keyHash = hashKey(key.trim().toUpperCase());

    const rows = await sql`
      SELECT expires_at, revoked_at
      FROM license_keys
      WHERE key_hash = ${keyHash}
      LIMIT 1
    `;

    if (!rows.length) {
      return json(res, 200, {
        ok: true,
        valid: false,
        message: "License key tidak ditemukan."
      });
    }

    const item = rows[0];

    if (item.revoked_at) {
      return json(res, 200, {
        ok: true,
        valid: false,
        message: "License key sudah dicabut."
      });
    }

    const [status] = await sql`
      SELECT (${item.expires_at} > NOW()) AS active
    `;

    if (!status.active) {
      return json(res, 200, {
        ok: true,
        valid: false,
        message: "License key sudah kedaluwarsa."
      });
    }

    return json(res, 200, {
      ok: true,
      valid: true,
      message: "License key aktif.",
      expiresAt: item.expires_at
    });

  } catch (error) {
    console.error("VERIFY API ERROR:", error);

    return json(res, 500, {
      ok: false,
      valid: false,
      message: "Terjadi kesalahan pada server."
    });
  }
}
