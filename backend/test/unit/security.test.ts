import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../../src/modules/auth/password.js";
import { hasRole } from "../../src/common/auth/roles.guard.js";
import { readAvatar, DEFAULT_AVATAR } from "../../src/modules/developer-profile/domain/avatar.js";
import { ConfigError, loadConfig } from "../../src/config/env.js";
import { DISPLAY_NAME_PATTERN } from "../../src/modules/auth/dto/auth.dto.js";

describe("password hashing", () => {
  it("verifies the right password and rejects the wrong one", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(hash).toMatch(/^scrypt\$32768\$8\$1\$/);
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("correct horse batterY", hash)).toBe(false);
  });

  it("salts every hash", async () => {
    expect(await hashPassword("same password!")).not.toBe(await hashPassword("same password!"));
  });

  it("rejects malformed stored hashes instead of throwing", async () => {
    expect(await verifyPassword("x", "plaintext")).toBe(false);
    expect(await verifyPassword("x", "bcrypt$1$2$3$4$5")).toBe(false);
  });
});

describe("hasRole", () => {
  it("lets SUPER_ADMIN through every check and others only when listed", () => {
    expect(hasRole("SUPER_ADMIN", ["ADMIN"])).toBe(true);
    expect(hasRole("ADMIN", ["ADMIN"])).toBe(true);
    expect(hasRole("MENTOR", ["ADMIN"])).toBe(false);
    expect(hasRole("STUDENT", ["ADMIN", "MENTOR"])).toBe(false);
  });
});

describe("readAvatar", () => {
  it("keeps valid values and replaces unknown ones with defaults", () => {
    expect(readAvatar({ outfit: "violet", skinTone: "tone4" })).toEqual({ outfit: "violet", skinTone: "tone4" });
    expect(readAvatar({ outfit: "pirate", skinTone: 7 })).toEqual(DEFAULT_AVATAR);
    expect(readAvatar(null)).toEqual(DEFAULT_AVATAR);
  });
});

describe("display name rule", () => {
  it.each(["Ada", "Grace Hopper", "dev_42", "Łukasz-K", "a.b.c"])("accepts %s", (name) => expect(DISPLAY_NAME_PATTERN.test(name)).toBe(true));
  it.each(["ab", " Ada", "Ada ", "<script>", "a".repeat(33), "-dash"])("rejects %j", (name) => expect(DISPLAY_NAME_PATTERN.test(name)).toBe(false));
});

describe("loadConfig", () => {
  const base = { DATABASE_URL: "postgresql://u:p@127.0.0.1:5432/db", JWT_SECRET: "x".repeat(32) };

  it("accepts a valid environment", () => {
    expect(loadConfig(base)).toMatchObject({ port: 3000, nodeEnv: "development", authRateLimit: 10 });
  });

  it.each([
    [{ ...base, JWT_SECRET: "short" }, /JWT_SECRET/],
    [{ ...base, DATABASE_URL: "mysql://x" }, /DATABASE_URL/],
    [{ ...base, PORT: "99999" }, /PORT/],
    [{ ...base, NODE_ENV: "staging" }, /NODE_ENV/],
    [{ ...base, API_DOCS: "yes" }, /API_DOCS/],
    [{ ...base, HOST: "http://0.0.0.0" }, /HOST/],
    [{ ...base, HOST: "127.0.0.1:3000" }, /HOST/],
  ])("refuses a bad environment %#", (env, message) => {
    expect(() => loadConfig(env)).toThrow(ConfigError);
    expect(() => loadConfig(env)).toThrow(message);
  });

  it("binds to loopback and serves API docs by default outside production", () => {
    expect(loadConfig(base)).toMatchObject({ host: "127.0.0.1", apiDocs: true, codeRunner: "docker" });
    expect(loadConfig({ ...base, HOST: "0.0.0.0", API_DOCS: "false" })).toMatchObject({ host: "0.0.0.0", apiDocs: false });
  });

  it("turns API docs and code execution off in production unless docs are opted in", () => {
    const production = { ...base, NODE_ENV: "production" };
    expect(loadConfig(production)).toMatchObject({ apiDocs: false, codeRunner: "disabled" });
    // Even an explicit CODE_RUNNER=docker cannot enable execution in production.
    expect(loadConfig({ ...production, CODE_RUNNER: "docker", API_DOCS: "true" })).toMatchObject({ apiDocs: true, codeRunner: "disabled" });
    // The function in AWS may run there, once it is named in full.
    const lambda = { ...production, CODE_RUNNER: "lambda", AWS_REGION: "eu-central-1", JUDGE_FUNCTION: "codearena-judge" };
    expect(loadConfig(lambda)).toMatchObject({ codeRunner: "lambda", judgeFunction: { region: "eu-central-1", name: "codearena-judge" } });
    expect(() => loadConfig({ ...lambda, AWS_REGION: undefined })).toThrow("AWS_REGION");
    expect(() => loadConfig({ ...lambda, JUDGE_FUNCTION: "a b" })).toThrow("JUDGE_FUNCTION");
  });

  it("never includes secret values in error messages", () => {
    try {
      loadConfig({ ...base, JWT_SECRET: "tiny-secret-value" });
    } catch (error) {
      expect(String(error)).not.toContain("tiny-secret-value");
    }
  });
});
