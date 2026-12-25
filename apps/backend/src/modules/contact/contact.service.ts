import httpStatus from 'http-status';
import AppError from '../../builder/app-error';
import config from '../../config/env';
import { sendEmail } from '../../utils/send-email';
import { TContact } from './contact.type';

// Sends a contact message to the newsroom; replying to that mail answers the reader.
const submitContact = async ({ name, email, message }: TContact) => {
  try {
    await sendEmail({
      to: config.contact_email || config.auth_user_email,
      replyTo: { name, address: email },
      subject: `Contact form: ${name}`,
      text: `${message}\n\n${name} <${email}>`,
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('❌ Failed to send a contact message:', error);
    throw new AppError(
      httpStatus.SERVICE_UNAVAILABLE,
      'Message could not be sent',
    );
  }
};

export const ContactService = {
  submitContact,
};
