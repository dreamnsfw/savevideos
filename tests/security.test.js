import test from "node:test";
import assert from "node:assert/strict";
import {
  isPublicAddress,
  validateMediaUrl,
  resolveMediaTarget,
} from "../server/security.js";
import { detectMediaType } from "../server/media.js";

test("rejects local, reserved, mapped and malformed addresses", () => {
  for (const address of [
    "127.0.0.1",
    "10.0.0.1",
    "172.16.2.1",
    "192.168.1.1",
    "169.254.169.254",
    "0.0.0.0",
    "100.64.0.1",
    "224.0.0.1",
    "192.0.2.1",
    "::",
    "::1",
    "fc00::1",
    "fe80::1",
    "ff00::1",
    "2001:db8::1",
    "::ffff:127.0.0.1",
    "invalid",
  ])
    assert.equal(isPublicAddress(address), false, address);
  assert.equal(isPublicAddress("8.8.8.8"), true);
  assert.equal(isPublicAddress("2606:4700:4700::1111"), true);
});
test("enforces exact allowed host, scheme, credentials and port", () => {
  for (const url of [
    "http://media.w3.org/a.mp4",
    "https://media.w3.org.evil.test/a",
    "https://user:pass@media.w3.org/a",
    "https://media.w3.org:444/a",
    "file:///tmp/a",
    "https://127.0.0.1/a",
  ])
    assert.throws(() => validateMediaUrl(url));
  assert.equal(
    validateMediaUrl("https://media.w3.org/a#fragment").href,
    "https://media.w3.org/a",
  );
});
test("rejects DNS answer if any address is private", async () => {
  await assert.rejects(
    resolveMediaTarget("https://media.w3.org/a", {
      resolver: async () => [
        { address: "8.8.8.8", family: 4 },
        { address: "127.0.0.1", family: 4 },
      ],
    }),
    /unsafe/,
  );
  await assert.rejects(
    resolveMediaTarget("https://media.w3.org/a", { resolver: async () => [] }),
    /unsafe/,
  );
});
test("pins validated DNS addresses without a second resolver call", async () => {
  let calls = 0;
  const target = await resolveMediaTarget("https://media.w3.org/a", {
    resolver: async () => {
      calls++;
      return [{ address: "8.8.8.8", family: 4 }];
    },
  });
  const result = await new Promise((resolve, reject) =>
    target.lookup("media.w3.org", {}, (error, address, family) =>
      error ? reject(error) : resolve({ address, family }),
    ),
  );
  assert.deepEqual(result, { address: "8.8.8.8", family: 4 });
  assert.equal(calls, 1);
});
test("identifies supported binary signatures and rejects HTML", () => {
  assert.equal(
    detectMediaType(Buffer.from("<!doctype html><title>video</title>")),
    null,
  );
  assert.equal(
    detectMediaType(
      Buffer.from([
        0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d,
      ]),
    ),
    "mp4",
  );
  assert.equal(detectMediaType(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])), "webm");
  assert.equal(detectMediaType(Buffer.from("OggSabc")), "ogg");
  assert.equal(detectMediaType(Buffer.from("ID3abc")), "mp3");
});
