import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import test from "node:test";
import {
  DEFAULT_SETTINGS,
  validateSettings,
} from "../src/controllers/settingsController.js";
import settingsRoutes from "../src/routes/settingsRoutes.js";

test("valid settings normalize and preserve the supported configuration", () => {
  const result = validateSettings({
    ...DEFAULT_SETTINGS,
    website_name: "  Portfolio  ",
    logo_url: "https://cdn.example.com/logo.png",
    timezone: "America/New_York",
    maintenance_mode: true,
  });

  assert.equal(result.error, undefined);
  assert.equal(result.settings.website_name, "Portfolio");
  assert.equal(result.settings.maintenance_mode, true);
});

test("settings reject unsupported keys and invalid URLs", () => {
  assert.match(
    validateSettings({ ...DEFAULT_SETTINGS, private_key: "never store this" }).error,
    /unsupported fields/i,
  );
  assert.match(
    validateSettings({ ...DEFAULT_SETTINGS, logo_url: "javascript:alert(1)" }).error,
    /HTTP or HTTPS URL/i,
  );
  assert.match(
    validateSettings({
      ...DEFAULT_SETTINGS,
      logo_url: "https://user:password@example.com/logo.png",
    }).error,
    /HTTP or HTTPS URL/i,
  );
});

test("settings validate theme, color, language, and timezone", () => {
  assert.match(
    validateSettings({ ...DEFAULT_SETTINGS, theme: "system" }).error,
    /Theme must be/i,
  );
  assert.match(
    validateSettings({ ...DEFAULT_SETTINGS, primary_color: "red" }).error,
    /hexadecimal color/i,
  );
  assert.match(
    validateSettings({ ...DEFAULT_SETTINGS, default_language: "English" }).error,
    /language code/i,
  );
  assert.match(
    validateSettings({ ...DEFAULT_SETTINGS, timezone: "Not/A_Timezone" }).error,
    /IANA timezone/i,
  );
});

test("settings read, write, and asset upload routes require admin authentication", async (t) => {
  const app = express();
  app.use(express.json());
  app.use("/api", settingsRoutes);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}/api/admin/settings`;
  const responses = await Promise.all([
    fetch(baseUrl),
    fetch(baseUrl, { method: "PUT", headers: { "Content-Type": "application/json" }, body: "{}" }),
    fetch(`${baseUrl}/assets/site`, { method: "POST", headers: { "Content-Type": "image/png" }, body: Buffer.from("image") }),
  ]);

  assert.deepEqual(responses.map((response) => response.status), [401, 401, 401]);
});
