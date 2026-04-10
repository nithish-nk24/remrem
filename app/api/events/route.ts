import { NextResponse } from "next/server";
import { computeReminderTimes, eventSchema } from "@/lib/reminders";
import { supabase } from "@/lib/supabase";

export async function POST(request: Request) {
  const json = await request.json();
  const parsed = eventSchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const eventData = parsed.data;

  const { data: eventRow, error: eventError } = await supabase
    .from("events")
    .insert({
      title: eventData.title,
      description: eventData.description ?? null,
      event_at: eventData.eventAt,
      channels: eventData.channels,
      targets: eventData.targets
    })
    .select("id")
    .single();

  if (eventError || !eventRow) {
    return NextResponse.json({ error: eventError?.message ?? "Failed to create event" }, { status: 500 });
  }

  const reminderTimes = computeReminderTimes(eventData.eventAt, eventData.offsetsMinutes);

  const reminderRows = reminderTimes.flatMap((time, index) =>
    eventData.channels.map((channel) => ({
      event_id: eventRow.id,
      channel,
      reminder_at: time,
      offset_minutes: eventData.offsetsMinutes[index],
      payload: {
        title: eventData.title,
        description: eventData.description,
        message: `Reminder (${eventData.offsetsMinutes[index]}m before): ${eventData.title}`,
        ...eventData.targets
      }
    }))
  );

  const { error: reminderError } = await supabase.from("reminders").insert(reminderRows);
  if (reminderError) {
    return NextResponse.json({ error: reminderError.message }, { status: 500 });
  }

  return NextResponse.json({ eventId: eventRow.id, remindersCreated: reminderRows.length });
}
