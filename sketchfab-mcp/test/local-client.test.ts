import { randomUUID } from "node:crypto";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { SketchfabAuth } from "../src/auth.js";
import { loadConfig } from "../src/config.js";
import { resolveClient, saveClient } from "../src/local-client.js";

it.runIf(process.platform === "win32")("keeps Windows OAuth credentials outside the repo and supports a running MCP client",async () => {
  const folder = await mkdtemp(path.join(tmpdir(), "sf-windows-"));
  const clientFile = path.join(folder,"client.dpapi");
  const config = { ...loadConfig({}), clientFile, tokenFile:path.join(folder,"tokens.json"),
    clientId:null, clientSecret:null, apiToken:null };
  const credentials = { clientId:randomUUID(), clientSecret:randomUUID() };
  const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async (_url,opts) => {
    const body = opts?.body as URLSearchParams;
    if (body.get("client_secret") !== credentials.clientSecret || body.get("client_id") !== credentials.clientId) {
      throw new Error("App credentials do not match");
    }
    return Response.json({access_token:randomUUID(),expires_in:3600});
  });
  const auth = new SketchfabAuth(config, undefined, {fetchImpl});
  expect(()=>saveClient(config,{...credentials,clientSecret:" "})).toThrow();
  saveClient(config,credentials);
  const encrypted = await readFile(clientFile);
  expect(encrypted.includes(credentials.clientSecret)).toBe(false);
  expect(encrypted.includes(credentials.clientId)).toBe(false);
  expect(()=>saveClient(config,credentials)).toThrow();
  expect(resolveClient({...config,...credentials}).clientId===credentials.clientId).toBe(true);
  expect((await auth.status()).kind).toBe("none");
  await auth.exchangeCode(randomUUID());
  expect((await auth.status()).kind).toBe("oauth");
  expect(fetchImpl).toHaveBeenCalledOnce();
  expect(JSON.stringify(await auth.status()).includes(credentials.clientSecret)).toBe(false);
}, 35000);
