import { describe, it, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import User from '../src/models/User.js';
import Issue, { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../src/models/Issue.js';
import { createApp } from '../src/app.js';

process.env.JWT_SECRET = 'test_jwt_secret_key';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.NODE_ENV = 'test';

describe('User & Issue Models', () => {
  it('validates User fields and hashes password on save', async () => {
    const user = new User({
      name: '  Alice  ',
      email: 'ALICE@Example.com',
      password: 'password123',
    });

    await user.validate();
    assert.equal(user.name, 'Alice');
    assert.equal(user.email, 'alice@example.com');

    // Trigger Mongoose pre-save middleware manually to verify password hashing
    // without requiring a live MongoDB connection.
    let hashed = false;
    const origSave = user.save;
    assert.equal(typeof origSave, 'function');

    // Run pre-save hooks via schema.s.hooks
    const preSaveHooks = User.schema.s.hooks._pres.get('save') || [];
    for (const hook of preSaveHooks) {
      await hook.fn.call(user);
      hashed = true;
    }

    assert.equal(hashed, true);
    assert.notEqual(user.password, 'password123');
    assert.equal(await user.comparePassword('password123'), true);
    assert.equal(await user.comparePassword('wrongpass'), false);
  });

  it('rejects invalid User email and short password', async () => {
    const badUser = new User({
      name: 'Bob',
      email: 'not-an-email',
      password: '123',
    });

    await assert.rejects(() => badUser.validate(), (err) => {
      assert.ok(err.errors.email);
      assert.ok(err.errors.password);
      return true;
    });
  });

  it('validates Issue schema enums and defaults', async () => {
    const userId = new mongoose.Types.ObjectId();
    const issue = new Issue({
      title: 'Login bug',
      description: 'Button does not respond',
      user: userId,
    });

    await issue.validate();
    assert.equal(issue.priority, 'Medium');
    assert.equal(issue.status, 'Open');
    assert.deepEqual(ISSUE_PRIORITIES, ['Low', 'Medium', 'High']);
    assert.deepEqual(ISSUE_STATUSES, ['Open', 'In Progress', 'Resolved']);

    const badIssue = new Issue({
      title: 'Bad enum',
      description: 'Testing enum validation',
      priority: 'Urgent',
      status: 'Closed',
      user: userId,
    });

    await assert.rejects(() => badIssue.validate(), (err) => {
      assert.ok(err.errors.priority);
      assert.ok(err.errors.status);
      return true;
    });
  });
});

describe('Auth API Routes & JWT Cookie Middleware', () => {
  let server;
  let baseUrl;
  const origFindOne = User.findOne;
  const origCreate = User.create;
  const origFindById = User.findById;

  before(async () => {
    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(() => {
    User.findOne = origFindOne;
    User.create = origCreate;
    User.findById = origFindById;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('GET /api/health returns 200 ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { status: 'ok' });
  });

  it('POST /api/auth/register returns 400 on bad inputs', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'test@example.com', password: '123' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(body.message);
  });

  it('POST /api/auth/register returns 409 if email already exists', async () => {
    User.findOne = async () => ({ _id: new mongoose.Types.ObjectId(), email: 'dup@example.com' });

    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dup User',
        email: 'dup@example.com',
        password: 'password123',
      }),
    });
    assert.equal(res.status, 409);
  });

  it('POST /api/auth/register creates user, sets httpOnly cookie, and returns 201', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    User.findOne = async () => null;
    User.create = async (data) => ({
      _id: fakeId,
      name: data.name,
      email: data.email,
      createdAt: new Date().toISOString(),
    });

    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'password123',
      }),
    });

    assert.equal(res.status, 201);
    const setCookie = res.headers.get('set-cookie');
    assert.ok(setCookie);
    assert.match(setCookie, /token=/);
    assert.match(setCookie, /HttpOnly/i);

    const body = await res.json();
    assert.equal(body.user.email, 'jane@example.com');
    assert.equal(body.user.name, 'Jane Doe');
    assert.equal(body.user.password, undefined);
  });

  it('POST /api/auth/login returns 401 on invalid credentials and 200 with cookie on valid credentials', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const fakeUser = {
      _id: fakeId,
      name: 'Jane Doe',
      email: 'jane@example.com',
      createdAt: new Date().toISOString(),
      comparePassword: async (pw) => pw === 'password123',
    };

    User.findOne = () => ({
      select: async () => fakeUser,
    });

    const badRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'jane@example.com', password: 'wrong' }),
    });
    assert.equal(badRes.status, 401);

    const okRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'jane@example.com', password: 'password123' }),
    });
    assert.equal(okRes.status, 200);
    const setCookie = okRes.headers.get('set-cookie');
    assert.ok(setCookie);
    assert.match(setCookie, /token=/);
    assert.match(setCookie, /HttpOnly/i);
  });

  it('GET /api/auth/me returns 401 without cookie and 200 with valid JWT cookie', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(unauthRes.status, 401);

    const badTokenRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: 'token=invalid.jwt.token' },
    });
    assert.equal(badTokenRes.status, 401);

    const fakeId = new mongoose.Types.ObjectId();
    const token = jwt.sign({ id: fakeId.toString() }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });
    User.findById = async (id) =>
      id === fakeId.toString()
        ? { _id: fakeId, name: 'Jane Doe', email: 'jane@example.com', createdAt: '2026-01-01' }
        : null;

    const okRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: `token=${token}` },
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.equal(body.user.email, 'jane@example.com');
  });

  it('POST /api/auth/logout clears the token cookie', async () => {
    const res = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' });
    assert.equal(res.status, 200);
    const setCookie = res.headers.get('set-cookie');
    assert.ok(setCookie);
    assert.match(setCookie, /token=;/);
  });
});
