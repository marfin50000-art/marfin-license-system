
import {
  getSql, json, methodNotAllowed,
  readBody, hashKey, generateKey
} from "./_db.js";

const allowedDurations = new Set([
  3600, 7200,
  ...Array.from({ length: 30 }, (_, i) => (i + 1) * 86400)
]);

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return methodNotAllowed(res, ["POST"]);
  }

  try {
    const body = readBody(req);
    const deviceId = body.deviceId;
    const duration = Number(body.durationSeconds);

    if (
      typeof deviceId !== "string" ||
      !/^[a-zA-Z0-9-]{20,100}$/.test(deviceId)
    ) {
      return json(res, 400, {
        ok: false,
        message: "ID perangkat tidak valid."
      });
    }

    if (!allowedDurations.has(duration)) {
      return json(res, 400, {
        ok: false,
        message: "Durasi tidak valid."
      });
    }

    const sql = getSql();

    const [settings] = await sql`
      SELECT maintenance FROM settings WHERE id = 1
    `;

    if (settings?.maintenance) {
      return json(res, 503, {
        ok: false,
        message: "Sistem sedang maintenance."
      });
    }

    // Hanya key yang belum dicabut dan belum kedaluwarsa
    // yang menghalangi perangkat mengambil key baru.
    const existing = await sql`
      SELECT id FROM license_keys
      WHERE device_id = ${deviceId}
        AND revoked_at IS NULL
        AND expires_at > NOW()
      LIMIT 1
    `;

    if (existing.length) {
      return json(res, 429, {
        ok: false,
        message: "Perangkat masih memiliki key aktif."
      });
    }

    const key = generateKey();
    const keyHash = hashKey(key);

    const rows = await sql`
      INSERT INTO license_keys
        (key_hash, key_prefix, duration_seconds,
         expires_at, device_id)
      VALUES
        (${keyHash}, ${key.slice(0, 15)}, ${duration},
         NOW() + (${duration} * INTERVAL '1 second'),
         ${deviceId})
      RETURNING id, expires_at
    `;

    return json(res, 201, {
      ok: true,
      key,
      expiresAt: rows[0].expires_at,
      message: "License key berhasil dibuat."
    });

  } catch (error) {
    console.error("GETKEY ERROR:", error);
    return json(res, 500, {
      ok: false,
      message: "Gagal membuat license key."
    });
  }
}
