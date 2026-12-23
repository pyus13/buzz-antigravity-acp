import { describe, expect, it } from "vitest";
import {
  adopt,
  carry,
  DEFAULTS,
  describeMigration,
  readConfig,
  sameShape,
  sessionShape,
  SYNCED_SCHEMA,
  withSyncedSettings,
} from "../src/config.js";

describe("readConfig", () => {
  it("fills every field from the defaults", () => {
    expect(readConfig(undefined)).toEqual(DEFAULTS);
    expect(readConfig("nonsense")).toEqual(DEFAULTS);
  });

  it("keeps valid values and replaces invalid ones", () => {
    expect(
      readConfig({ model: " gemini-3.8-flash ", effort: "low", mode: "bypassPermissions", approvals: "all", workspace: "  ", scope: "channel", instructions: "x" }),
    ).toEqual({ model: "gemini-3.8-flash", effort: "low", mode: "bypassPermissions", approvals: "all", instructions: "x", workspace: "~/.buzz", scope: "channel" });
    expect(readConfig({ mode: "plan" }).mode).toBe("plan");
    expect(readConfig({ mode: "yolo", approvals: "nope", scope: "everything", model: 3 })).toMatchObject({
      mode: "auto",
      approvals: "buzz",
      scope: "thread",
      model: "",
    });
  });
});

describe("synced settings", () => {
  it("lists only the settings that may sync", () => {
    expect(Object.keys(SYNCED_SCHEMA)).toEqual(["model", "effort", "scope", "mode", "approvals"]);
    expect(SYNCED_SCHEMA.mode).toContain("bypassPermissions");
    expect(SYNCED_SCHEMA.approvals).toEqual(["buzz", "all"]);
  });

  it("takes synced values and keeps this device's for the rest", () => {
    const local = { ...DEFAULTS, effort: "high", workspace: "~/w", instructions: "local" };
    expect(withSyncedSettings(local, {})).toEqual(local);
    expect(withSyncedSettings(local, { model: "auto", effort: "", workspace: "/elsewhere" })).toEqual({
      ...local,
      model: "auto",
      effort: "",
    });
  });
});

describe("sessionShape", () => {
  it("changes with the workspace or scope, not instructions, model or mode", () => {
    const base = readConfig({});
    expect(sessionShape({ ...base, model: "auto", mode: "plan", instructions: "new" })).toBe(sessionShape(base));
    expect(sessionShape({ ...base, workspace: "~/w" })).not.toBe(sessionShape(base));
    expect(sessionShape({ ...base, scope: "channel" })).not.toBe(sessionShape(base));
  });

  it("keeps a session saved before 2.1 on its workspace and scope", () => {
    const old = JSON.stringify(["old instructions", "~/.buzz", "thread"]);
    expect(sameShape(old, JSON.stringify(["/home/test/.buzz", "thread"]))).toBe(true);
    expect(sameShape(old, JSON.stringify(["/home/test/.buzz", "channel"]))).toBe(false);
  });
});

describe("changing harness", () => {
  it("carries instructions and a chosen workspace, and adopts them", () => {
    expect(carry({})).toEqual({});
    const carried = carry({ instructions: "Review PRs", workspace: "~/code" });
    expect(carried).toEqual({ instructions: "Review PRs", workspace: "~/code" });
    expect(adopt(carried, { ...DEFAULTS })).toEqual({ ...DEFAULTS, instructions: "Review PRs", workspace: "~/code" });
    expect(carry(adopt(carried, { ...DEFAULTS }))).toEqual(carried);
  });

  it("describes migrations with Buzz's own ids", () => {
    expect(describeMigration({ model: "auto", scope: "channel" })).toEqual([
      { id: "model", label: "Model", isOverride: true },
      { id: "thinking", label: "Thinking", isOverride: false },
      { id: "sessions", label: "Sessions", isOverride: true, unchangedKey: "channel" },
      { id: "permissions", label: "Permissions", isOverride: false },
    ]);
    expect(describeMigration({ mode: "bypassPermissions" }).find((row) => row.id === "permissions").isOverride).toBe(true);
    expect(describeMigration({ mode: "auto", approvals: "all" }).find((row) => row.id === "permissions").isOverride).toBe(true);
  });
});
