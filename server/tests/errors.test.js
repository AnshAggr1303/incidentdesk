import { jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { buildApp } from '../src/app.js';
import { validate } from '../src/middleware/validate.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { AppError } from '../src/utils/AppError.js';
import { objectId } from '../src/validation/common.js';
import { loginNewUser } from './helpers.js';

// A tiny app with test-only routes, wired with the real middleware.
function buildTestApp() {
  const app = express();
  app.use(express.json());
  app.post('/echo', validate({ body: z.object({ name: z.string().min(1) }) }), (req, res) => {
    res.json(req.validated.body);
  });
  app.get('/things/:id', validate({ params: z.object({ id: objectId }) }), (req, res) => {
    res.json({ id: req.validated.params.id });
  });
  app.get('/boom', async () => {
    throw new Error('mongo secret internals');
  });
  app.get('/teapot', async () => {
    throw new AppError(409, 'INVALID_TRANSITION', 'Nope', { a: 1 });
  });
  app.get('/dup', async () => {
    throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
  });
  app.use(errorHandler);
  return app;
}

const app = buildTestApp();

describe('error handling', () => {
  it('returns 404 NOT_FOUND shape for unknown routes', async () => {
    const realApp = buildApp({ clientOrigin: 'http://x' });
    const { api } = await loginNewUser(realApp);
    const res = await api.get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.error).toHaveProperty('details', null);
  });

  it('returns 400 with field details for an invalid body', async () => {
    const res = await request(app).post('/echo').send({ name: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0]).toMatchObject({ in: 'body', field: 'name' });
  });

  it('accepts a valid body', async () => {
    const res = await request(app).post('/echo').send({ name: 'api' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ name: 'api' });
  });

  it('returns 400 for an invalid ObjectId param', async () => {
    const res = await request(app).get('/things/abc');
    expect(res.status).toBe(400);
    expect(res.body.error.details[0]).toMatchObject({ in: 'params', field: 'id' });
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/echo')
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('uses the AppError status, code and details', async () => {
    const res = await request(app).get('/teapot');
    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: 'INVALID_TRANSITION',
      message: 'Nope',
      details: { a: 1 },
    });
  });

  it('maps a Mongo duplicate key error to 409 CONFLICT', async () => {
    const res = await request(app).get('/dup');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('hides unknown errors behind a generic 500', async () => {
    const stderr = jest.spyOn(process.stderr, 'write').mockImplementation(() => true);
    const res = await request(app).get('/boom');
    stderr.mockRestore();
    expect(res.status).toBe(500);
    expect(res.body.error).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong',
      details: null,
    });
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });
});
