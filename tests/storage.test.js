import { test } from "node:test";
import assert from "node:assert/strict";
import { ensureTemporarySpace, preparationBudget } from "../server/storage.js";
test("known track sizes reserve actual preparation space while unknown inputs keep the full bound", () => {
  const cap = 512 * 1024 * 1024;
  assert.equal(
    preparationBudget({ videoBytes: 142500799, audioBytes: 17110010 }, cap),
    159610809,
  );
  assert.equal(
    preparationBudget({ videoBytes: null, audioBytes: 17110010 }, cap),
    cap,
  );
  assert.equal(
    preparationBudget({ videoBytes: -1, audioBytes: 17110010 }, cap),
    cap,
  );
  assert.ok(
    preparationBudget(
      { audioOnly: true, audioBytes: 17110010, duration: 1057 },
      cap,
    ) <
      64 * 1024 * 1024,
  );
});
test("preparation refuses a full disk with actionable 507 before writing media", async () => {
  await assert.rejects(
    ensureTemporarySpace("unused", 104857600, async () => ({
      bavail: 0,
      bfree: 1000000,
      bsize: 4096,
    })),
    (e) => e.status === 507 && /disk space/i.test(e.message),
  );
});
test("preparation accounts for both input and output files and a safety margin", async () => {
  const required = 104857600 * 2 + 16 * 1024 * 1024;
  await assert.rejects(
    ensureTemporarySpace("unused", 104857600, async () => ({
      bavail: required - 1,
      bsize: 1,
    })),
    (e) => e.status === 507,
  );
  await ensureTemporarySpace("unused", 104857600, async () => ({
    bavail: required,
    bsize: 1,
  }));
});
