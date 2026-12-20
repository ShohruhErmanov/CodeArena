import { describe, expect, it } from "vitest";
import { devAdminSettings } from "../../src/modules/admin/dev-admin.js";

const valid = {
  NODE_ENV: "development",
  DATABASE_URL: "postgresql://codearena:db-secret@127.0.0.1:54329/codearena",
  DEV_ADMIN_EMAIL: " Admin@Example.com ",
  DEV_ADMIN_PASSWORD: "a long passphrase",
};

describe("devAdminSettings", () => {
  it("accepts the local development database and normalizes the email", () => {
    expect(devAdminSettings(valid)).toMatchObject({ email: "admin@example.com", password: "a long passphrase" });
  });

  it.each([
    ["production", { NODE_ENV: "production" }],
    ["an unset NODE_ENV", { NODE_ENV: undefined }],
    ["the test database", { DATABASE_URL: "postgresql://u:p@127.0.0.1:54329/codearena_test" }],
    ["another port", { DATABASE_URL: "postgresql://u:p@127.0.0.1:5432/codearena" }],
    ["a remote host", { DATABASE_URL: "postgresql://u:p@db.example.com:54329/codearena" }],
    ["a host hidden in a parameter", { DATABASE_URL: `${valid.DATABASE_URL}?host=db.example.com` }],
    ["a missing database", { DATABASE_URL: undefined }],
    ["a missing email", { DEV_ADMIN_EMAIL: undefined }],
    ["a missing password", { DEV_ADMIN_PASSWORD: undefined }],
    ["a short password", { DEV_ADMIN_PASSWORD: "tooshort" }],
  ])("refuses %s without revealing secrets", (_name, change) => {
    let message = "";
    try {
      devAdminSettings({ ...valid, ...change });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/must/);
    expect(message).not.toMatch(/db-secret|tooshort|a long passphrase/);
  });
});
