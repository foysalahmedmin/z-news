import express from 'express';
import httpStatus from 'http-status';
import supertest from 'supertest';

jest.mock('../../../utils/send-email', () => ({ sendEmail: jest.fn() }));

import error from '../../../middlewares/error.middleware';
import { sendEmail } from '../../../utils/send-email';
import ContactRoutes from '../contact.route';

const app = express();
app.use(express.json());
app.use('/api/contact', ContactRoutes);
app.use(error);
const request = supertest(app);

const message = {
  name: 'Rahim',
  email: 'rahim@example.com',
  message: 'Hello',
};

describe('POST /api/contact', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('mails the message and lets the newsroom reply to the sender', async () => {
    const res = await request.post('/api/contact').send(message);

    expect(res.status).toBe(httpStatus.OK);
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        replyTo: { name: 'Rahim', address: 'rahim@example.com' },
        text: expect.stringContaining('Hello'),
      }),
    );
  });

  it('rejects an invalid message without sending anything', async () => {
    const res = await request
      .post('/api/contact')
      .send({ ...message, email: 'rahim', message: ' ' });

    expect(res.status).toBe(httpStatus.BAD_REQUEST);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('tells the sender when the mail fails', async () => {
    (sendEmail as jest.Mock).mockRejectedValueOnce(new Error('SMTP password'));

    const res = await request.post('/api/contact').send(message);

    expect(res.status).toBe(httpStatus.SERVICE_UNAVAILABLE);
    expect(JSON.stringify(res.body)).not.toContain('SMTP password');
  });

  it('allows five messages in 15 minutes', async () => {
    await request.post('/api/contact').send(message);
    await request.post('/api/contact').send(message);
    const sixth = await request.post('/api/contact').send(message);

    expect(sixth.status).toBe(httpStatus.TOO_MANY_REQUESTS);
  });
});
