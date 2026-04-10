import { z } from "zod";

export const channelSchema = z.enum(["email", "telegram", "whatsapp", "webhook"]);

export const eventSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  eventAt: z.string().datetime(),
  offsetsMinutes: z.array(z.number().int().nonnegative()).min(1),
  channels: z.array(channelSchema).min(1),
  targets: z.object({
    email: z.string().email().optional(),
    telegramChatId: z.string().optional(),
    whatsappNumber: z.string().optional(),
    webhookUrl: z.string().url().optional()
  })
});

export type ReminderEventInput = z.infer<typeof eventSchema>;

export type ReminderChannel = z.infer<typeof channelSchema>;

export function computeReminderTimes(eventAtIso: string, offsetsMinutes: number[]) {
  const eventAtMs = Date.parse(eventAtIso);
  return offsetsMinutes.map((minutes) => new Date(eventAtMs - minutes * 60_000).toISOString());
}

export async function sendByChannel(channel: ReminderChannel, body: Record<string, unknown>) {
  switch (channel) {
    case "email":
      return sendViaResend(body);
    case "telegram":
      return sendViaTelegram(body);
    case "whatsapp":
      return sendViaWhatsapp(body);
    case "webhook":
      return sendViaWebhook(body);
  }
}

async function sendViaResend(body: Record<string, unknown>) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is missing");
  const to = String(body.email ?? "");
  if (!to) throw new Error("No email target provided");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL ?? "RemRem <onboarding@resend.dev>",
      to,
      subject: `Reminder: ${body.title}`,
      text: String(body.message ?? "")
    })
  });

  if (!response.ok) throw new Error(`Resend failed: ${response.status}`);
}

async function sendViaTelegram(body: Record<string, unknown>) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) throw new Error("TELEGRAM_BOT_TOKEN is missing");
  const chatId = String(body.telegramChatId ?? "");
  if (!chatId) throw new Error("No telegramChatId provided");

  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: body.message
    })
  });

  if (!response.ok) throw new Error(`Telegram failed: ${response.status}`);
}

async function sendViaWhatsapp(body: Record<string, unknown>) {
  const endpoint = process.env.WHATSAPP_PROVIDER_URL;
  if (!endpoint) throw new Error("WHATSAPP_PROVIDER_URL is missing");
  const token = process.env.WHATSAPP_PROVIDER_TOKEN;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({
      to: body.whatsappNumber,
      message: body.message
    })
  });

  if (!response.ok) throw new Error(`WhatsApp provider failed: ${response.status}`);
}

async function sendViaWebhook(body: Record<string, unknown>) {
  const webhookUrl = String(body.webhookUrl ?? "");
  if (!webhookUrl) throw new Error("No webhookUrl provided");

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!response.ok) throw new Error(`Webhook failed: ${response.status}`);
}
