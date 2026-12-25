import express from 'express';
import supertest from 'supertest';
import AppError from '../../builder/app-error';
import error from '../error.middleware';

const app = express();
app.use(express.json());
app.post('/echo', (req, res) => {
  res.json(req.body);
});
app.get('/app-error', () => {
  throw new AppError(404, 'News not found');
});
app.get('/bug', () => {
  throw new Error('connect ECONNREFUSED db.internal:27017');
});
app.use(error);

describe('error middleware', () => {
  it('answers a body that is not JSON with 400, not 500', async () => {
    const res = await supertest(app)
      .post('/echo')
      .set('Content-Type', 'application/json')
      .send('null');
    expect(res.status).toBe(400);
  });

  it('keeps the status and message of an AppError', async () => {
    const res = await supertest(app).get('/app-error');
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('News not found');
  });

  it('logs an unexpected error and tells the client nothing about it', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = await supertest(app).get('/bug');
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('db.internal');
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});
