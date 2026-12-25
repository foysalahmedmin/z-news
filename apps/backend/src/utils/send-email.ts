import nodemailer from 'nodemailer';
import config from '../config/env';

export const sendEmail = async ({
  to,
  subject,
  text,
  html,
}: {
  to: string;
  subject: string;
  text: string;
  html: string;
}) => {
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    requireTLS: true,
    // Port 587 starts in plain text and upgrades with STARTTLS; `secure` is for port 465.
    auth: {
      user: config.auth_user_email,
      pass: config.auth_user_email_password,
    },
  });

  await transporter.sendMail({
    from: config.auth_user_email,
    to,
    subject,
    text,
    html,
  });
};
