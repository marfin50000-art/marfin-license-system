export default async function handler(req, res) {
  const secret = process.env.WEBHOOK_SETUP_SECRET;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const hookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;

  if (!secret || req.query.key !== secret) {
    return res.status(403).json({ ok: false });
  }

  const result = await fetch(
    `https://api.telegram.org/bot${token}/setWebhook`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: "https://marfin-license-system.vercel.app/api/telegram",
        secret_token: hookSecret
      })
    }
  );

  return res.status(200).json(await result.json());
}
