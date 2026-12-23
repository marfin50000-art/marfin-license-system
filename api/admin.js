
import {
  getSql,
  json,
  methodNotAllowed,
  readBody,
  requireAdmin,
  hashKey,
  generateKey
} from "./_db.js";

const DURATION = 86400;

export default async function handler(req, res) {
  if (!["GET", "POST"].includes(req.method)) {
    return methodNotAllowed(res, ["GET", "POST"]);
  }

  if (!requireAdmin(req, res)) return;

  try {
    const sql = getSql();

    if (req.method === "GET") {
      const [settings] = await sql`
        SELECT maintenance FROM settings WHERE id = 1
      `;

      const keys = await sql`
        SELECT
          id,
          key_prefix,
          duration_seconds,
          created_at,
          expires_at,
          revoked_at,
          note
        FROM license_keys
        ORDER BY created_at DESC
        LIMIT 100
      `;

      return json(res, 200, {
        ok: true,
        maintenance: settings?.maintenance ?? false,
        keys
      });
    }

    const body = readBody(req);

    // GENERATE KEY 10 DIGIT
    if (body.action === "create") {
      const note = typeof body.note === "string"
        ? body.note.trim().slice(0, 120)
        : "";

      let key;
      let rows;

      // Coba ulang jika terjadi benturan key
      for (let attempt = 0; attempt < 5; attempt++) {
        key = generateKey();
        const keyHash = hashKey(key);

        rows = await sql`
          INSERT INTO license_keys (
            key_hash,
            key_prefix,
            duration_seconds,
            expires_at,
            note
          )
          VALUES (
            ${keyHash},
            ${key},
            ${DURATION},
            NOW() + INTERVAL '24 hours',
            ${note}
          )
          ON CONFLICT (key_hash) DO NOTHING
          RETURNING id, expires_at
        `;

        if (rows.length > 0) break;
      }

      if (!rows || rows.length === 0) {
        return json(res, 503, {
          ok: false,
          message: "Gagal membuat key unik. Silakan coba lagi."
        });
      }

      return json(res, 201, {
        ok: true,
        key,
        id: rows[0].id,
        expiresAt: rows[0].expires_at,
        message: "Key 10 digit berhasil dibuat."
      });
    }

    // REVOKE KEY
    if (body.action === "revoke") {
      const id = Number(body.id);

      if (!Number.isSafeInteger(id) || id < 1) {
        return json(res, 400, {
          ok: false,
          message: "ID key tidak valid."
        });
      }

      const rows = await sql`
        UPDATE license_keys
        SET revoked_at = NOW()
        WHERE id = ${id}
          AND revoked_at IS NULL
        RETURNING id
      `;

      return json(res, 200, {
        ok: true,
        revoked: rows.length > 0,
        message: rows.length > 0
          ? "Key berhasil dicabut."
          : "Key tidak ditemukan atau sudah dicabut."
      });
    }

    // MAINTENANCE
    if (body.action === "maintenance") {
      if (typeof body.enabled !== "boolean") {
        return json(res, 400, {
          ok: false,
          message: "Status maintenance tidak valid."
        });
      }

      await sql`
        INSERT INTO settings (id, maintenance, updated_at)
        VALUES (1, ${body.enabled}, NOW())
        ON CONFLICT (id)
        DO UPDATE SET
          maintenance = EXCLUDED.maintenance,
          updated_at = NOW()
      `;

      return json(res, 200, {
        ok: true,
        maintenance: body.enabled,
        message: body.enabled
          ? "Maintenance diaktifkan."
          : "Maintenance dimatikan."
      });
    }

    return json(res, 400, {
      ok: false,
      message: "Aksi tidak dikenal."
    });

  } catch (error) {
    console.error("ADMIN API ERROR:", error);

    return json(res, 500, {
      ok: false,
      message: "Terjadi kesalahan pada server."
    });
  }
}
