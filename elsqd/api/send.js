export default async function handler(request, response) {
  if (request.method !== "POST") {
    return response.status(405).json({ error: "Method Not Allowed" });
  }

  // Простейшая проверка Origin (если запрос не с твоего домена — отсекаем)
  const origin = request.headers.origin || "";
  const referer = request.headers.referer || "";
  const allowed = ["https://elsanketa.vercel.app"];
  if (origin && !allowed.some(o => origin.startsWith(o)) && !referer.includes("elsanketa.vercel.app")) {
    return response.status(403).json({ error: "Forbidden" });
  }

  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    return response.status(500).json({ error: "Webhook not configured" });
  }

  const body = request.body || {};
  const embeds = body.embeds;

  // Разрешаем отправлять ТОЛЬКО embed, никакого content/@everyone
  if (!Array.isArray(embeds) || embeds.length !== 1) {
    return response.status(400).json({ error: "Invalid payload" });
  }

  const embed = embeds[0];
  if (typeof embed.title !== "string" || !Array.isArray(embed.fields)) {
    return response.status(400).json({ error: "Invalid embed" });
  }

  // Защита от слишком длинных полей
  for (const f of embed.fields) {
    if (typeof f.name !== "string" || typeof f.value !== "string" || f.value.length > 1024) {
      return response.status(400).json({ error: "Invalid field" });
    }
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "Анкета",
        allowed_mentions: { parse: [] }, // запрет любых пингов
        embeds: [embed],
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Discord: ${res.status} ${text}`);
    }

    return response.status(200).json({ ok: true });
  } catch (err) {
    return response.status(500).json({ ok: false, error: err.message });
  }
}
