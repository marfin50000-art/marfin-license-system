
import {
  getSql, json, methodNotAllowed,
  readBody, hashKey, generateKey
} from "./_db.js";

const DURATION = 86400;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return methodNotAllowed(res, ["POST"]);
  }

  try {
    const body = readBody(req);
    const deviceId = body.deviceId;

    if (
      typeof deviceId !== "string" ||
      !/^[a-zA-Z0-9-]{20,100}$/.test(deviceId)
    ) {
      return json(res, 400, {
        ok: false,
        message: "ID perangkat tidak valid."
      });
    }

    const sql = getSql();

    const [settings] = await sql`
      SELECT maintenance FROM settings WHERE id = 1
    `;

    if (!settings) {
      return json(res, 503, {
        ok: false,
        message: "Pengaturan sistem belum tersedia."
      });
    }

    if (settings.maintenance) {
      return json(res, 503, {
        ok: false,
        message: "Sistem sedang maintenance."
      });
    }

    const key = generateKey();
    const keyHash = hashKey(key);

    const rows = await sql`
      WITH device_lock AS MATERIALIZED (
        SELECT pg_advisory_xact_lock(
          hashtextextended(${deviceId}, 0)
        )
      ),
      existing AS MATERIALIZED (
        SELECT id
        FROM license_keys, device_lock
        WHERE device_id = ${deviceId}
          AND revoked_at IS NULL
          AND expires_at > NOW()
        LIMIT 1
      ),
      inserted AS (
        INSERT INTO license_keys (
          key_hash,
          key_prefix,
          duration_seconds,
          expires_at,
          device_id
        )
        SELECT
          ${keyHash},
          ${key.slice(0, 15)},
          ${DURATION},
          NOW() + INTERVAL '24 hours',
          ${deviceId}
        WHERE NOT EXISTS (SELECT 1 FROM existing)
        RETURNING id, expires_at
      )
      SELECT id, expires_at, TRUE AS created
      FROM inserted

      UNION ALL

      SELECT id, NULL::timestamptz, FALSE AS created
      FROM existing

      LIMIT 1
    `;

    if (!rows.length || !rows[0].created) {
      return json(res, 429, {
        ok: false,
        message: "Perangkat ini masih memiliki key aktif."
      });
    }

    return json(res, 201, {
      ok: true,
      key,
      expiresAt: rows[0].expires_at,
      message: "License key berhasil dibuat."
    });

  } catch (error) {
    console.error("GET KEY ERROR:", error);

    return json(res, 500, {
      ok: false,
      message: "Gagal membuat license key."
    });
  }
}
