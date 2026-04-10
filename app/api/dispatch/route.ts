import { NextResponse } from "next/server";
import { sendByChannel } from "@/lib/reminders";
import { supabase } from "@/lib/supabase";

export async function POST() {
  const nowIso = new Date().toISOString();

  const { data: reminders, error } = await supabase
    .from("reminders")
    .select("id, channel, payload")
    .lte("reminder_at", nowIso)
    .eq("status", "pending")
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const results = await Promise.all(
    (reminders ?? []).map(async (reminder) => {
      try {
        await sendByChannel(reminder.channel, reminder.payload as Record<string, unknown>);
        await supabase
          .from("reminders")
          .update({ status: "sent", sent_at: new Date().toISOString() })
          .eq("id", reminder.id);

        return { id: reminder.id, status: "sent" };
      } catch (dispatchError) {
        await supabase
          .from("reminders")
          .update({ status: "failed", error_message: String(dispatchError) })
          .eq("id", reminder.id);

        return { id: reminder.id, status: "failed", error: String(dispatchError) };
      }
    })
  );

  return NextResponse.json({ processed: results.length, results });
}
