import nodemailer from 'nodemailer';
import config from '../config/env';

export const sendEmail = async ({
  to,
  replyTo,
  subject,
  text,
  html,
}: {
  to: string;
  replyTo?: { name: string; address: string };
  subject: string;
  text: string;
  html?: string;
}) => {
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    // Port 587 starts in plain text and upgrades with STARTTLS; `secure` is for port 465.
    port: 587,
    secure: false,
    requireTLS: true,
    auth: {
      user: config.auth_user_email,
      pass: config.auth_user_email_password,
    },
  });

  await transporter.sendMail({
    from: config.auth_user_email,
    to,
    replyTo,
    subject,
    text,
    html,
  });
};
