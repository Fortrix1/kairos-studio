import nodemailer from "nodemailer";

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

/** Sends an owner notification when SMTP credentials are configured in the server environment. */
export async function notifyOwnerOfContactRequest(input: ContactNotification): Promise<boolean> {
  if (!SMTP_USER || !SMTP_PASS) {
    console.warn("[email] SMTP_USER/SMTP_PASS are not configured; skipping owner notification");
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

  const lines = [
    "New Kairos Studio free audit request",
    "",
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Business type: ${input.businessType || "Not provided"}`,
    `Website: ${input.website || "Not provided"}`,
    "",
    "Message:",
    input.message || "No message provided",
  ];

  await transporter.sendMail({
    from: `Kairos Studio <${SMTP_USER}>`,
    to: NOTIFY_TO,
    replyTo: input.email,
    subject: `New free audit request from ${input.name}`,
    text: lines.join("\n"),
  });

  return true;
}
