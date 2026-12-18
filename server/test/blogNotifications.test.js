import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import test from "node:test";
import {
  createBlogHandlers,
  validateBlogPost,
} from "../src/controllers/blogController.js";
import { createMessageHandler } from "../src/controllers/messageController.js";
import { createNotificationHandlers } from "../src/controllers/adminNotificationsController.js";
import adminBlogRoutes from "../src/routes/adminBlogRoutes.js";
import adminNotificationsRoutes from "../src/routes/adminNotificationsRoutes.js";

const messageId = "d48eb02b-4c16-433e-9eb3-3ce1f328c489";
const submissionKey = "2a1753ee-5d7f-4fa9-9b07-9a9a31131d89";

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

const validPost = {
  title: "A useful article",
  slug: "a-useful-article",
  description: "A short article description.",
  content: "First paragraph.\n\nSecond paragraph.",
  category: "Engineering",
  tags: ["Node.js", "PostgreSQL"],
  image_url: null,
  status: "draft",
  published_at: null,
};

test("blog post validation requires valid fields and rejects unsupported values", () => {
  assert.equal(validateBlogPost(validPost).error, undefined);
  assert.match(validateBlogPost({ ...validPost, slug: "Upper Case" }).error, /Slug/);
  assert.match(validateBlogPost({ ...validPost, content: " " }).error, /content is required/i);
  assert.match(validateBlogPost({ ...validPost, private_field: "secret" }).error, /unsupported fields/i);
  assert.match(
    validateBlogPost({ ...validPost, image_url: "javascript:alert(1)" }).error,
    /HTTP or HTTPS/i,
  );
  assert.match(
    validateBlogPost({ ...validPost, status: "published", published_at: "2026-02-31" }).error,
    /Publication date/i,
  );
});

test("public blog detail only queries published posts and treats drafts as missing", async () => {
  let executedSql = "";
  const handlers = createBlogHandlers({
    async query(sql) {
      executedSql = sql;
      return { rows: [] };
    },
  });
  const response = createResponse();
  await handlers.getPublishedPost({ params: { slug: "draft-post" } }, response);
  assert.equal(response.statusCode, 404);
  assert.match(executedSql, /status = 'published'/);
});

test("public blog detail returns readable content for a published slug", async () => {
  const handlers = createBlogHandlers({
    async query(_sql, values) {
      assert.deepEqual(values, ["published-article"]);
      return { rows: [{ ...validPost, slug: values[0], status: "published" }] };
    },
  });
  const response = createResponse();
  await handlers.getPublishedPost(
    { params: { slug: "published-article" } },
    response,
  );
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.data.content, validPost.content);
});

test("public blog listing filters only published rows", async () => {
  const queries = [];
  const handlers = createBlogHandlers({
    async query(sql, values) {
      queries.push({ sql, values });
      return sql.includes("COUNT(*)")
        ? { rows: [{ total: "0" }] }
        : { rows: [] };
    },
  });
  const response = createResponse();
  await handlers.listPublishedPosts(
    { query: { page: "1", search: "systems", category: "Engineering" } },
    response,
  );
  assert.equal(response.statusCode, 200);
  assert.equal(queries.length, 2);
  assert.ok(queries.every(({ sql }) => /status = 'published'/.test(sql)));
  assert.deepEqual(queries[0].values, ["%systems%", "Engineering"]);
});

test("admin blog handlers create, edit, publish, and delete posts", async () => {
  let storedPost = null;
  const db = {
    async query(sql, values) {
      if (sql.includes("INSERT INTO public.blog_posts")) {
        storedPost = {
          ...Object.fromEntries(
            ["title", "slug", "description", "content", "category", "tags", "image_url", "status", "published_at"]
              .map((field, index) => [field, values[index]]),
          ),
          id: messageId,
        };
        return { rows: [storedPost] };
      }
      if (sql.includes("UPDATE public.blog_posts") && sql.includes("SET status =")) {
        storedPost = {
          ...storedPost,
          status: values[0],
          published_at: values[0] === "published" ? "2026-12-18T10:00:00.000Z" : null,
        };
        return { rows: [storedPost] };
      }
      if (sql.includes("UPDATE public.blog_posts")) {
        storedPost = {
          ...storedPost,
          ...Object.fromEntries(
            ["title", "slug", "description", "content", "category", "tags", "image_url", "status", "published_at"]
              .map((field, index) => [field, values[index]]),
          ),
        };
        return { rows: [storedPost] };
      }
      if (sql.includes("DELETE FROM public.blog_posts")) {
        const deleted = storedPost;
        storedPost = null;
        return { rows: deleted ? [{ id: deleted.id }] : [] };
      }
      throw new Error("Unexpected test query.");
    },
  };
  const handlers = createBlogHandlers(db);
  const createdResponse = createResponse();
  await handlers.createPost({ body: validPost }, createdResponse);
  assert.equal(createdResponse.statusCode, 201);

  const updatedInput = { ...validPost, title: "An updated article" };
  const updateResponse = createResponse();
  await handlers.updatePost({ params: { id: messageId }, body: updatedInput }, updateResponse);
  assert.equal(updateResponse.statusCode, 200);
  assert.equal(updateResponse.body.data.title, updatedInput.title);

  const publishResponse = createResponse();
  await handlers.updatePostStatus(
    { params: { id: messageId }, body: { status: "published" } },
    publishResponse,
  );
  assert.equal(publishResponse.statusCode, 200);
  assert.equal(publishResponse.body.data.status, "published");

  const unpublishResponse = createResponse();
  await handlers.updatePostStatus(
    { params: { id: messageId }, body: { status: "draft" } },
    unpublishResponse,
  );
  assert.equal(unpublishResponse.body.data.status, "draft");

  const deleteResponse = createResponse();
  await handlers.deletePost({ params: { id: messageId } }, deleteResponse);
  assert.equal(deleteResponse.statusCode, 200);
  assert.equal(storedPost, null);
});

test("contact submission retries reuse one message and notification failures do not fail submission", async () => {
  const messages = new Map();
  const notifications = new Set();
  let failNextNotification = true;
  const db = {
    async query(sql, values) {
      if (sql.includes("INSERT INTO public.messages")) {
        const key = values[4];
        if (key && messages.has(key)) return { rows: [] };
        const row = {
          id: messageId,
          created_at: "2026-12-18T10:00:00.000Z",
          sender_name: values[0],
          sender_email: values[1],
          subject: values[2],
          body: values[3],
        };
        if (key) messages.set(key, row);
        else messages.set(messageId, row);
        return { rows: [{ id: row.id, created_at: row.created_at }] };
      }
      if (sql.includes("WHERE submission_key = $1")) {
        const row = messages.get(values[0]);
        return { rows: row ? [row] : [] };
      }
      if (sql.includes("INSERT INTO public.admin_notifications")) {
        if (failNextNotification) {
          failNextNotification = false;
          throw new Error("notification storage unavailable");
        }
        notifications.add(values[0]);
        return { rows: [] };
      }
      throw new Error("Unexpected test query.");
    },
  };
  const handler = createMessageHandler(db);
  const request = {
    body: {
      sender_name: "Jane Doe",
      sender_email: "jane@example.com",
      subject: "A project",
      body: "I would like to discuss a project.",
    },
    get: () => submissionKey,
  };

  const firstResponse = createResponse();
  await handler(request, firstResponse);
  assert.equal(firstResponse.statusCode, 201);
  assert.equal(firstResponse.body.success, true);

  const retryResponse = createResponse();
  await handler(request, retryResponse);
  assert.equal(retryResponse.statusCode, 200);
  assert.equal(messages.size, 1);
  assert.equal(notifications.size, 1);

  const changedRequest = {
    ...request,
    body: { ...request.body, body: "A different message." },
  };
  const conflictResponse = createResponse();
  await handler(changedRequest, conflictResponse);
  assert.equal(conflictResponse.statusCode, 409);
  assert.equal(messages.size, 1);
});

test("notification mark-all updates unread records", async () => {
  let updateQuery = "";
  const handlers = createNotificationHandlers({
    async query(sql) {
      updateQuery = sql;
      return { rowCount: 3 };
    },
  });
  const response = createResponse();
  await handlers.markAllAsRead({}, response);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body.data, { updated: 3 });
  assert.match(updateQuery, /WHERE is_read = false/);
});

test("notifications can be marked read or unread and deleted", async () => {
  const queries = [];
  const handlers = createNotificationHandlers({
    async query(sql, values) {
      queries.push({ sql, values });
      if (sql.includes("UPDATE public.admin_notifications")) {
        return {
          rows: [{
            id: messageId,
            title: "New contact message",
            message: "Jane sent a contact message.",
            is_read: values[0],
            created_at: "2026-12-18T10:00:00.000Z",
          }],
        };
      }
      if (sql.includes("DELETE FROM public.admin_notifications")) {
        return { rows: [{ id: values[0] }] };
      }
      throw new Error("Unexpected test query.");
    },
  });

  for (const is_read of [true, false]) {
    const response = createResponse();
    await handlers.updateNotificationStatus(
      { params: { id: messageId }, body: { is_read } },
      response,
    );
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data.is_read, is_read);
  }
  const deleteResponse = createResponse();
  await handlers.deleteNotification({ params: { id: messageId } }, deleteResponse);
  assert.equal(deleteResponse.statusCode, 200);
  assert.equal(queries.length, 3);
});

test("admin blog and notification endpoints reject unauthenticated requests", async (t) => {
  const app = express();
  app.use("/api/admin/blog", adminBlogRoutes);
  app.use("/api/admin/notifications", adminNotificationsRoutes);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => {
    server.closeAllConnections();
    server.close(resolve);
  }));
  const address = server.address();
  const responses = await Promise.all([
    fetch(`http://127.0.0.1:${address.port}/api/admin/blog`),
    fetch(`http://127.0.0.1:${address.port}/api/admin/notifications`),
  ]);
  assert.deepEqual(responses.map((response) => response.status), [401, 401]);
});
