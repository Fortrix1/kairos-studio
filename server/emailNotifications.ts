import nodemailer from "nodemailer";

const EMAIL_RELAY_URL = process.env.EMAIL_RELAY_URL ?? "";
const EMAIL_RELAY_SECRET = process.env.EMAIL_RELAY_SECRET ?? "";
const SMTP_HOST = process.env.SMTP_HOST ?? "smtp.gmail.com";
const SMTP_PORT = Number(process.env.SMTP_PORT ?? "465");
const SMTP_SECURE = (process.env.SMTP_SECURE ?? "true").toLowerCase() !== "false";
const SMTP_USER = process.env.SMTP_USER ?? "";
const SMTP_PASS = process.env.SMTP_PASS ?? "";
const NOTIFY_TO = process.env.CONTACT_NOTIFICATION_EMAIL ?? "getkariosstudio@gmail.com";

export type ContactNotification = {
  name: string;
  email: string;
  businessType?: string;
  website?: string;
  message?: string;
};

function messageFor(input: ContactNotification) {
  const subject = `New free audit request from ${input.name}`;
  const text = [
    "New Kairos Studio free audit request",
    "",
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Business type: ${input.businessType || "Not provided"}`,
    `Website: ${input.website || "Not provided"}`,
    "",
    "Message:",
    input.message || "No message provided",
  ].join("\n");
  return { subject, text };
}

/** Sends an owner notification through an HTTPS relay on Render Free, or SMTP elsewhere. */
export async function notifyOwnerOfContactRequest(input: ContactNotification): Promise<boolean> {
  const { subject, text } = messageFor(input);

  if (EMAIL_RELAY_URL && EMAIL_RELAY_SECRET) {
    const response = await fetch(EMAIL_RELAY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret: EMAIL_RELAY_SECRET,
        to: NOTIFY_TO,
        replyTo: input.email,
        subject,
        text,
      }),
    });
    if (!response.ok) throw new Error(`Email relay returned HTTP ${response.status}`);
    const result = (await response.json()) as { ok?: boolean; error?: string };
    if (!result.ok) throw new Error(result.error || "Email relay rejected the request");
    return true;
  }

  if (!SMTP_USER || !SMTP_PASS) {
    console.warn("[email] EMAIL_RELAY_URL/EMAIL_RELAY_SECRET are not configured; skipping owner notification");
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  await transporter.sendMail({
    from: `Kairos Studio <${SMTP_USER}>`,
    to: NOTIFY_TO,
    replyTo: input.email,
    subject,
    text,
  });

  return true;
}
