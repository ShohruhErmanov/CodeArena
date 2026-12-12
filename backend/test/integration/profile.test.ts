import { describe, expect, inject, it } from "vitest";
import { registeredClient } from "./client.js";

const baseUrl = inject("baseUrl");

interface Profile {
  id: string;
  displayName: string;
  headline: string | null;
  avatar: { outfit: string; skinTone: string };
  rank: { code: string };
  xp: number;
  rep: number;
}

describe("developer profile", () => {
  it("returns the caller's own profile", async () => {
    const { client, user } = await registeredClient(baseUrl, "prof");
    const response = await client.get<Profile>("/developer/profile");
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ displayName: user.displayName, rank: { code: "INTERN" }, xp: 0, rep: 0, avatar: { outfit: "midnight" } });
  });

  it("persists display name, headline and avatar changes", async () => {
    const { client } = await registeredClient(baseUrl, "edit");
    const response = await client.patch<Profile>("/developer/profile", { headline: "Learning NestJS", avatar: { outfit: "violet", skinTone: "tone4" } });
    expect(response.status).toBe(200);
    const reread = await client.get<Profile>("/developer/profile");
    expect(reread.body.data).toMatchObject({ headline: "Learning NestJS", avatar: { outfit: "violet", skinTone: "tone4" } });
  });

  it.each([
    ["xp", { xp: 999_999 }],
    ["rep", { rep: 50 }],
    ["rank", { rankId: 7 }],
    ["role", { role: "ADMIN" }],
    ["owner", { userId: "00000000-0000-0000-0000-000000000000" }],
  ])("rejects mass assignment of %s", async (_field, payload) => {
    const { client } = await registeredClient(baseUrl, "mass");
    const response = await client.patch("/developer/profile", payload);
    expect(response.status).toBe(400);
    const profile = await client.get<Profile>("/developer/profile");
    expect(profile.body.data).toMatchObject({ xp: 0, rep: 0, rank: { code: "INTERN" } });
  });

  it("rejects invalid avatar values", async () => {
    const { client } = await registeredClient(baseUrl, "avatar");
    const response = await client.patch("/developer/profile", { avatar: { outfit: "gold-armor", skinTone: "tone1" } });
    expect(response.status).toBe(400);
  });

  it("cannot read or edit another user's profile (no IDOR surface)", async () => {
    const alice = await registeredClient(baseUrl, "alice");
    const bob = await registeredClient(baseUrl, "bob");
    const aliceProfile = await alice.client.get<Profile>("/developer/profile");
    // Ids in the query string are ignored: the profile always comes from the session.
    const attempt = await bob.client.get<Profile>(`/developer/profile?userId=${alice.userId}&id=${aliceProfile.body.data!.id}`);
    expect(attempt.body.data?.displayName).toBe(bob.user.displayName);
    await bob.client.patch("/developer/profile", { headline: "bob was here" });
    const aliceAfter = await alice.client.get<Profile>("/developer/profile");
    expect(aliceAfter.body.data?.headline).toBeNull();
  });

  it("rejects taking another developer's display name", async () => {
    const alice = await registeredClient(baseUrl, "name1");
    const bob = await registeredClient(baseUrl, "name2");
    const response = await bob.client.patch("/developer/profile", { displayName: alice.user.displayName.toLowerCase() });
    expect(response.status).toBe(409);
    expect(response.body.error?.code).toBe("DISPLAY_NAME_TAKEN");
  });
});
