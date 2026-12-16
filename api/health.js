
import {
  getSql,
  json,
  methodNotAllowed
} from "./_db.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return methodNotAllowed(res, ["GET"]);
  }

  try {
    const sql = getSql();

    const rows = await sql`
      SELECT maintenance
      FROM settings
      WHERE id = 1
    `;

    return json(res, 200, {
      ok: true,
      service: "MARFIN VIP GET KEY",
      maintenance: rows[0]?.maintenance ?? false,
      version: "2.0.0"
    });

  } catch (error) {
    console.error("HEALTH API ERROR:", error);

    return json(res, 500, {
      ok: false,
      message: "Server sedang mengalami gangguan."
    });
  }
}
