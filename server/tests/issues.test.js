import { describe, it, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import User from '../src/models/User.js';
import Issue from '../src/models/Issue.js';
import { createApp } from '../src/app.js';

process.env.JWT_SECRET = 'test_jwt_secret_key';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.NODE_ENV = 'test';

describe('Protected Issue CRUD API', () => {
  let server;
  let baseUrl;
  let userId;
  let otherUserId;
  let authCookie;

  const origFindByIdUser = User.findById;
  const origIssueCreate = Issue.create;
  const origIssueFind = Issue.find;
  const origIssueFindById = Issue.findById;

  before(async () => {
    userId = new mongoose.Types.ObjectId();
    otherUserId = new mongoose.Types.ObjectId();
    const token = jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });
    authCookie = `token=${token}`;

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(() => {
    User.findById = origFindByIdUser;
    Issue.create = origIssueCreate;
    Issue.find = origIssueFind;
    Issue.findById = origIssueFindById;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  function mockLoggedInUser() {
    User.findById = async (id) =>
      id === userId.toString()
        ? { _id: userId, id: userId.toString(), name: 'Tester', email: 'tester@example.com' }
        : null;
  }

  it('rejects unauthenticated requests with 401', async () => {
    const res = await fetch(`${baseUrl}/api/issues`);
    assert.equal(res.status, 401);
  });

  it('POST /api/issues validates fields and creates an issue linked to req.user', async () => {
    mockLoggedInUser();

    const badRes = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ title: '  ', description: 'Missing title' }),
    });
    assert.equal(badRes.status, 400);

    const badEnumRes = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ title: 'Bug', description: 'Desc', priority: 'Urgent' }),
    });
    assert.equal(badEnumRes.status, 400);

    let createdPayload;
    Issue.create = async (payload) => {
      createdPayload = payload;
      return {
        _id: new mongoose.Types.ObjectId(),
        ...payload,
        priority: payload.priority || 'Medium',
        status: payload.status || 'Open',
      };
    };

    const okRes = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({
        title: 'Fix auth cookie',
        description: 'Ensure cookie works in prod',
        priority: 'High',
      }),
    });
    assert.equal(okRes.status, 201);
    const body = await okRes.json();
    assert.equal(body.issue.title, 'Fix auth cookie');
    assert.equal(body.issue.priority, 'High');
    assert.equal(createdPayload.user.toString(), userId.toString());
  });

  it('GET /api/issues filters by user, search, status, priority and sorts newest first', async () => {
    mockLoggedInUser();

    let capturedFilter;
    let capturedSort;
    Issue.find = (filter) => {
      capturedFilter = filter;
      return {
        sort: async (sortObj) => {
          capturedSort = sortObj;
          return [{ _id: new mongoose.Types.ObjectId(), title: 'Auth (v2) bug', user: userId }];
        },
      };
    };

    const res = await fetch(
      `${baseUrl}/api/issues?search=auth%20(v2)&status=Open&priority=High`,
      { headers: { Cookie: authCookie } }
    );
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.issues.length, 1);
    assert.equal(capturedFilter.user.toString(), userId.toString());
    assert.deepEqual(capturedFilter.title, { $regex: 'auth \\(v2\\)', $options: 'i' });
    assert.equal(capturedFilter.status, 'Open');
    assert.equal(capturedFilter.priority, 'High');
    assert.deepEqual(capturedSort, { createdAt: -1 });

    const badQueryRes = await fetch(`${baseUrl}/api/issues?status=InvalidStatus`, {
      headers: { Cookie: authCookie },
    });
    assert.equal(badQueryRes.status, 400);
  });

  it('PUT /api/issues/:id handles invalid ObjectId, 404, 403, and updates owned issue', async () => {
    mockLoggedInUser();

    const invalidRes = await fetch(`${baseUrl}/api/issues/not-an-objectid`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ title: 'Updated' }),
    });
    assert.equal(invalidRes.status, 400);

    const missingId = new mongoose.Types.ObjectId();
    Issue.findById = async () => null;
    const notFoundRes = await fetch(`${baseUrl}/api/issues/${missingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ title: 'Updated' }),
    });
    assert.equal(notFoundRes.status, 404);

    const foreignId = new mongoose.Types.ObjectId();
    Issue.findById = async () => ({ _id: foreignId, user: otherUserId });
    const forbiddenRes = await fetch(`${baseUrl}/api/issues/${foreignId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ title: 'Updated' }),
    });
    assert.equal(forbiddenRes.status, 403);

    const ownedId = new mongoose.Types.ObjectId();
    const ownedDoc = {
      _id: ownedId,
      title: 'Old title',
      description: 'Old desc',
      priority: 'Low',
      status: 'Open',
      user: userId,
      save: async function () {
        return {
          _id: this._id,
          title: this.title,
          description: this.description,
          priority: this.priority,
          status: this.status,
          user: this.user,
        };
      },
    };
    Issue.findById = async () => ownedDoc;

    const okRes = await fetch(`${baseUrl}/api/issues/${ownedId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ title: 'New title', status: 'In Progress' }),
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.equal(body.issue.title, 'New title');
    assert.equal(body.issue.status, 'In Progress');
  });

  it('DELETE /api/issues/:id handles invalid ObjectId, 404, 403, and deletes owned issue', async () => {
    mockLoggedInUser();

    const invalidRes = await fetch(`${baseUrl}/api/issues/12345`, {
      method: 'DELETE',
      headers: { Cookie: authCookie },
    });
    assert.equal(invalidRes.status, 400);

    const missingId = new mongoose.Types.ObjectId();
    Issue.findById = async () => null;
    const notFoundRes = await fetch(`${baseUrl}/api/issues/${missingId}`, {
      method: 'DELETE',
      headers: { Cookie: authCookie },
    });
    assert.equal(notFoundRes.status, 404);

    const foreignId = new mongoose.Types.ObjectId();
    Issue.findById = async () => ({ _id: foreignId, user: otherUserId });
    const forbiddenRes = await fetch(`${baseUrl}/api/issues/${foreignId}`, {
      method: 'DELETE',
      headers: { Cookie: authCookie },
    });
    assert.equal(forbiddenRes.status, 403);

    let deleted = false;
    const ownedId = new mongoose.Types.ObjectId();
    Issue.findById = async () => ({
      _id: ownedId,
      user: userId,
      deleteOne: async () => {
        deleted = true;
      },
    });

    const okRes = await fetch(`${baseUrl}/api/issues/${ownedId}`, {
      method: 'DELETE',
      headers: { Cookie: authCookie },
    });
    assert.equal(okRes.status, 200);
    assert.equal(deleted, true);
  });
});
