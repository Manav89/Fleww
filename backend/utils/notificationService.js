import nodemailer from "nodemailer";

let cachedTransporter = null;

const getEmailTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return null;
  }

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  return cachedTransporter;
};

const getTwilioClient = async () => {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
    return null;
  }
  const { default: twilio } = await import("twilio");
  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
};

const normalizeWhatsAppNumber = (number) => {
  if (!number) return "";
  return number.startsWith("whatsapp:") ? number : `whatsapp:${number}`;
};

export const sendEmailNotification = async ({ to, subject, text, html }) => {
  const transporter = getEmailTransporter();
  if (!transporter) {
    console.warn("[notify] Email skipped (EMAIL_USER/PASS not set).");
    return { ok: false, skipped: true };
  }

  await transporter.sendMail({
    from: '"Fleww HQ" <no-reply@fleww.com>',
    to,
    subject,
    text,
    html,
  });

  return { ok: true };
};

export const sendSmsNotification = async ({ to, body }) => {
  const from = process.env.TWILIO_SMS_FROM;
  if (!to || !from) {
    return { ok: false, skipped: true };
  }

  const client = await getTwilioClient();
  if (!client) {
    return { ok: false, skipped: true };
  }

  await client.messages.create({ to, from, body });
  return { ok: true };
};

export const sendWhatsAppNotification = async ({ to, body }) => {
  const from = process.env.TWILIO_WHATSAPP_FROM;
  const normalizedTo = normalizeWhatsAppNumber(to);
  if (!normalizedTo || !from) {
    return { ok: false, skipped: true };
  }

  const client = await getTwilioClient();
  if (!client) {
    return { ok: false, skipped: true };
  }

  await client.messages.create({
    to: normalizedTo,
    from,
    body,
  });

  return { ok: true };
};

export const sendMultiChannelNotification = async ({
  email,
  mobile,
  subject,
  body,
}) => {
  const tasks = [];
  if (email) {
    tasks.push(sendEmailNotification({ to: email, subject, text: body }));
  }
  if (mobile) {
    tasks.push(sendSmsNotification({ to: mobile, body }));
    tasks.push(sendWhatsAppNotification({ to: mobile, body }));
  }

  const results = await Promise.allSettled(tasks);
  return results;
};
