"use server";

import { createClient } from "@/lib/supabase/server";
import { sendEmail, describeEmailError } from "@/lib/email/client";
import { generateSummary } from "./ai-actions";

export type EmailSummaryResult =
  | { ok: true; sentTo: string }
  | { ok: false; error: string };

/**
 * Emails the user their current AI task summary. Deliberately reuses
 * generateSummary() from ai-actions.ts rather than duplicating the
 * "fetch tasks + call Gemini" logic -- one source of truth for what the
 * summary actually says, whether it's shown on-screen or emailed.
 */
export async function emailSummary(): Promise<EmailSummaryResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { ok: false, error: "You must be logged in." };
  }

  const summaryResult = await generateSummary();
  if (!summaryResult.ok) {
    // Surface the same error generateSummary() would show inline (e.g. AI
    // rate limit) rather than a generic email failure -- the underlying
    // cause is identical.
    return { ok: false, error: summaryResult.error };
  }

  try {
    await sendEmail({
      to: user.email,
      subject: "Your FlowPin task summary",
      text: summaryResult.summary,
    });
    return { ok: true, sentTo: user.email };
  } catch (err) {
    console.error("emailSummary failed:", err);
    return { ok: false, error: describeEmailError(err) };
  }
}
