import { Resend } from "resend";

// Single shared client, mirroring lib/ai/client.ts's pattern -- one place
// for the API key, error handling, and send-domain logic.
let client: Resend | null = null;

function getClient(): Resend {
  if (!process.env.RESEND_API_KEY) {
    throw new Error(
      "RESEND_API_KEY is not set. Add it to .env.local (see .env.local.example)."
    );
  }
  if (!client) {
    client = new Resend(process.env.RESEND_API_KEY);
  }
  return client;
}

// Resend's shared sandbox sender -- works immediately with no DNS/domain
// setup. Without a verified custom domain, Resend only allows sending TO
// the email address the Resend account itself was signed up with (a free
// tier safeguard, not a bug). That's fine here since every email this app
// sends goes to the currently logged-in user's own address.
const FROM_ADDRESS = "FlowPin <onboarding@resend.dev>";

export async function sendEmail(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<void> {
  const resend = getClient();

  const { error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to: params.to,
    subject: params.subject,
    text: params.text,
  });

  if (error) {
    throw error;
  }
}

/**
 * Produces a clear, honest message for the specific case where Resend
 * rejects the recipient because no custom domain is verified -- this is a
 * known limitation of the free tier, not an app bug, so the user should
 * see why rather than a generic failure.
 */
export function describeEmailError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (message.toLowerCase().includes("verify a domain") || message.toLowerCase().includes("testing emails")) {
    return (
      "This email account isn't verified with the app's Resend sender yet. " +
      "Without a verified domain, Resend only delivers to the email address " +
      "the Resend account was signed up with."
    );
  }
  return "Couldn't send the email right now. Try again in a moment.";
}
