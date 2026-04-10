"use client";

import { FormEvent, useState } from "react";

const channelChoices = ["email", "telegram", "whatsapp", "webhook"] as const;

export default function HomePage() {
  const [output, setOutput] = useState<string>("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    const payload = {
      title: String(form.get("title") ?? ""),
      description: String(form.get("description") ?? ""),
      eventAt: new Date(String(form.get("eventAt") ?? "")).toISOString(),
      offsetsMinutes: String(form.get("offsetsMinutes") ?? "")
        .split(",")
        .map((item) => Number(item.trim()))
        .filter((n) => Number.isInteger(n) && n >= 0),
      channels: channelChoices.filter((name) => form.get(name) === "on"),
      targets: {
        email: String(form.get("email") ?? "") || undefined,
        telegramChatId: String(form.get("telegramChatId") ?? "") || undefined,
        whatsappNumber: String(form.get("whatsappNumber") ?? "") || undefined,
        webhookUrl: String(form.get("webhookUrl") ?? "") || undefined
      }
    };

    const response = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    setOutput(JSON.stringify(data, null, 2));
  }

  return (
    <main>
      <h1>RemRem: multi-reminder scheduler</h1>
      <p>Create one event and send reminders multiple times via email, Telegram, WhatsApp, and webhook.</p>

      <form onSubmit={onSubmit}>
        <input name="title" placeholder="Event title" required />
        <textarea name="description" placeholder="Description" rows={4} />
        <label>
          Event Date/Time
          <input type="datetime-local" name="eventAt" required />
        </label>
        <label>
          Reminder offsets (minutes before event, comma-separated)
          <input name="offsetsMinutes" placeholder="10080,1440,60,10" required />
        </label>

        <fieldset>
          <legend>Channels</legend>
          {channelChoices.map((choice) => (
            <label key={choice} style={{ marginRight: 12 }}>
              <input type="checkbox" name={choice} /> {choice}
            </label>
          ))}
        </fieldset>

        <input name="email" type="email" placeholder="Email target" />
        <input name="telegramChatId" placeholder="Telegram chat id" />
        <input name="whatsappNumber" placeholder="WhatsApp number" />
        <input name="webhookUrl" type="url" placeholder="Webhook URL" />

        <button type="submit">Create event and reminders</button>
      </form>

      <pre>{output}</pre>
    </main>
  );
}
