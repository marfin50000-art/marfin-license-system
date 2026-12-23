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
    const deviceId = body.deviceId;

    if (
      typeof key !== "string" ||
      !/^[0-9]{10}$/.test(key.trim())
    ) {
      return json(res, 400, {
        ok: false,
        valid: false,
        message: "Key harus terdiri dari 10 digit angka."
      });
    }

    if (
      typeof deviceId !== "string" ||
      !/^[a-zA-Z0-9-]{20,100}$/.test(deviceId)
    ) {
      return json(res, 400, {
        ok: false,
        valid: false,
        message: "ID perangkat tidak valid."
      });
    }

    const sql = getSql();

    const [settings] = await sql`
      SELECT maintenance FROM settings WHERE id = 1
    `;

    if (!settings || settings.maintenance) {
      return json(res, 503, {
        ok: false,
        valid: false,
        message: "Sistem tidak tersedia."
      });
    }

    const keyHash = hashKey(key.trim());

    // Ikat key yang belum memiliki perangkat.
    // UPDATE bersyarat memastikan hanya satu perangkat
    // yang berhasil mendapatkan ikatan pertama.
    await sql`
      UPDATE license_keys
      SET
        device_id = ${deviceId},
        activated_at = COALESCE(activated_at, NOW())
      WHERE key_hash = ${keyHash}
        AND device_id IS NULL
        AND revoked_at IS NULL
        AND expires_at > NOW()
    `;

    // Ambil data terbaru setelah proses pengikatan.
    const rows = await sql`
      SELECT expires_at, revoked_at, device_id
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

    if (!item.expires_at || new Date(item.expires_at) <= new Date()) {
      return json(res, 200, {
        ok: true,
        valid: false,
        message: "License key sudah kedaluwarsa."
      });
    }

    if (item.device_id !== deviceId) {
      return json(res, 200, {
        ok: true,
        valid: false,
        message: "License key terikat ke perangkat lain."
      });
    }

    return json(res, 200, {
      ok: true,
      valid: true,
      message: "License key aktif dan perangkat berhasil diverifikasi.",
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
