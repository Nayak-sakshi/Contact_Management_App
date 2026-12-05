const nodemailer = require("nodemailer");

function createPasswordResetMailer() {
  const { APP_URL, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  const production = process.env.NODE_ENV === "production";
  const logLink = !production && process.env.PASSWORD_RESET_LOG_LINK === "true";
  let appUrl;
  try {
    appUrl = new URL(APP_URL || (!production ? "http://localhost:5173" : ""));
  } catch {
    return null;
  }
  if (appUrl.protocol !== "https:" && (production || appUrl.protocol !== "http:")) return null;

  const resetLink = (token) => {
    const link = new URL("/reset-password", appUrl);
    link.hash = "token=" + token;
    return link.href;
  };
  if (logLink) {
    return async (_, token) => {
      console.log("Local password reset link: " + resetLink(token));
    };
  }

  if (!SMTP_HOST || !SMTP_FROM || Boolean(SMTP_USER) !== Boolean(SMTP_PASS)) return null;
  const port = Number(SMTP_PORT || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  const localRelay = !production && ["localhost", "127.0.0.1", "::1"].includes(SMTP_HOST);
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465 && !localRelay,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  return async (email, token) => {
    await transport.sendMail({
      from: SMTP_FROM,
      to: { address: email, name: "" },
      subject: "Reset your Ledger password",
      text: `Open this link to choose a new password:\n\n${resetLink(token)}\n\nThe link expires in 30 minutes and can be used once. If you didn't request it, you can ignore this email.`,
    });
  };
}

module.exports = createPasswordResetMailer();
