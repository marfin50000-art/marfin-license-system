import { getSql, json, generateKey, hashKey } from "./_db.js";

const DAY = 86400;
const durations = new Set([1, 7, 30]);

async function telegram(method, payload) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN belum diatur.");

  const response = await fetch(
    `https://api.telegram.org/bot${token}/${method}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }
  );

  const data = await response.json();
  if (!data.ok) throw new Error(data.description || "Telegram API error");
  return data.result;
}

async function send(chatId, text) {
  return telegram("sendMessage", { chat_id: chatId, text });
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return json(res, 405, { ok: false, message: "POST only" });
  }

  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

  if (
    secret &&
    req.headers["x-telegram-bot-api-secret-token"] !== secret
  ) {
    return json(res, 401, { ok: false, message: "Webhook secret salah." });
  }

  try {
    const update =
      req.body && typeof req.body === "object"
        ? req.body
        : JSON.parse(req.body || "{}");

    const msg = update.message;
    if (!msg || !msg.text || !msg.chat) {
      return json(res, 200, { ok: true });
    }

    const chatId = String(msg.chat.id);
    const userId = String(msg.from?.id || "");
    const text = msg.text.trim();

    const adminId = process.env.TELEGRAM_ADMIN_ID || "8348211996";
    const isAdmin = userId === adminId;

    if (text === "/start" || text === "/help") {
      await send(
        chatId,
        isAdmin
          ? "MARFIN MODZ KEY SYSTEM\nPerintah admin:\n/gen 1 [catatan] — key 1 hari\n/gen 7 [catatan] — key 7 hari\n/gen 30 [catatan] — key 30 hari\n/list — 10 key terbaru\n/status — status sistem\n/revoke ID — cabut key"
          : "Selamat datang di MARFIN MODZ KEY SYSTEM.\nUntuk meminta license key, hubungi admin MARFIN MODZ.\nKey tersedia 1 hari, 7 hari, dan 30 hari."
      );

      return json(res, 200, { ok: true });
    }

    if (!isAdmin) {
      await send(
        chatId,
        "Perintah ini hanya untuk admin. Hubungi admin MARFIN MODZ untuk meminta key."
      );
      return json(res, 200, { ok: true });
    }

    if (text.startsWith("/gen")) {
      const parts = text.split(/\s+/);
      const days = Number(parts[1]);

      if (!durations.has(days)) {
        await send(chatId, "Format: /gen 1 atau /gen 7 atau /gen 30 [catatan]");
        return json(res, 200, { ok: true });
      }

      const note = parts.slice(2).join(" ").slice(0, 120);
      const key = generateKey();
      const sql = getSql();

      const rows = await sql`
        INSERT INTO license_keys
          (key_hash, key_prefix, duration_seconds, expires_at, note)
        VALUES (
          ${hashKey(key)},
          ${key.slice(0, 15)},
          ${days * DAY},
          NOW() + (${days * DAY} * INTERVAL '1 second'),
          ${note}
        )
        RETURNING id, expires_at
      `;

      await send(
        chatId,
        `KEY BERHASIL DIBUAT\n${key}\nDurasi: ${days} hari\nKedaluwarsa: ${new Date(rows[0].expires_at).toLocaleString("id-ID")}\nID: ${rows[0].id}`
      );

      return json(res, 200, { ok: true });
    }

    if (text === "/status") {
      const sql = getSql();

      const [settings] = await sql`
        SELECT maintenance FROM settings WHERE id = 1
      `;

      const [count] = await sql`
        SELECT COUNT(*)::int AS total
        FROM license_keys
        WHERE revoked_at IS NULL AND expires_at > NOW()
      `;

      await send(
        chatId,
        `MARFIN MODZ KEY SYSTEM\nMaintenance: ${settings?.maintenance ? "ON" : "OFF"}\nKey aktif: ${count?.total ?? 0}`
      );

      return json(res, 200, { ok: true });
    }

    if (text === "/list") {
      const sql = getSql();

      const rows = await sql`
        SELECT id, key_prefix, duration_seconds, expires_at, revoked_at
        FROM license_keys
        ORDER BY created_at DESC
        LIMIT 10
      `;

      const lines = rows.map(
        k =>
          `#${k.id} ${k.key_prefix}… | ${Math.round(k.duration_seconds / DAY)} hari | ${
            k.revoked_at
              ? "CABUT"
              : new Date(k.expires_at) > new Date()
              ? "AKTIF"
              : "EXPIRED"
          }`
      );

      await send(
        chatId,
        "10 KEY TERBARU\n" + (lines.join("\n") || "Belum ada key.")
      );

      return json(res, 200, { ok: true });
    }

    if (text.startsWith("/revoke")) {
      const parts = text.split(/\s+/);
      const id = Number(parts[1]);

      if (!Number.isInteger(id) || id <= 0) {
        await send(chatId, "Format: /revoke ID\nContoh: /revoke 16");
        return json(res, 200, { ok: true });
      }

      const sql = getSql();

      const rows = await sql`
        UPDATE license_keys
        SET revoked_at = NOW()
        WHERE id = ${id} AND revoked_at IS NULL
        RETURNING id
      `;

      if (rows.length > 0) {
        await send(chatId, `KEY ID ${id} BERHASIL DICABUT`);
      } else {
        await send(chatId, `Key ID ${id} tidak ditemukan atau sudah dicabut.`);
      }

      return json(res, 200, { ok: true });
    }

    await send(chatId, "Perintah tidak dikenal. Ketik /help.");
    return json(res, 200, { ok: true });

  } catch (error) {
    console.error("TELEGRAM BOT ERROR:", error);
    return json(res, 200, { ok: false, message: "Bot error." });
  }
}
