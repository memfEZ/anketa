export default async function handler(request, response) {
  if (request.method !== "POST") {
    return response.status(405).json({ error: "Method Not Allowed" });
  }

  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    return response.status(500).json({ error: "Webhook not configured" });
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request.body),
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
