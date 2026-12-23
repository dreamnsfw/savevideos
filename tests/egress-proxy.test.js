import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { createEgressProxy } from "../server/egress-proxy.js";

function auth(url) {
  const parsed = new URL(url);
  return `Basic ${Buffer.from(`${parsed.username}:${parsed.password}`).toString("base64")}`;
}
function exchange(
  url,
  authority,
  { authorization = auth(url), method = "CONNECT", body = "" } = {},
) {
  const parsed = new URL(url);
  return new Promise((resolve, reject) => {
    const socket = net.connect({
      host: parsed.hostname,
      port: Number(parsed.port),
    });
    let data = "";
    socket.on("error", reject);
    socket.once("connect", () =>
      socket.write(
        `${method} ${authority} HTTP/1.1\r\nHost: ${authority}\r\n${authorization ? `Proxy-Authorization: ${authorization}\r\n` : ""}\r\n${body}`,
      ),
    );
    socket.on("data", (chunk) => {
      data += chunk;
      if (data.includes("\r\n\r\n")) {
        socket.destroy();
        resolve(data);
      }
    });
    socket.once("close", () => resolve(data));
  });
}
async function withProxy(options, callback) {
  const proxy = await createEgressProxy(options);
  try {
    await callback(proxy);
  } finally {
    await proxy.close();
  }
}

test("uses loopback ephemeral port and fresh random credentials", async () => {
  const first = await createEgressProxy();
  const second = await createEgressProxy();
  try {
    assert.equal(new URL(first.url).hostname, "127.0.0.1");
    assert.ok(Number(new URL(first.url).port) > 0);
    assert.notEqual(new URL(first.url).password, new URL(second.url).password);
    assert.equal(new URL(first.url).password.length, 64);
  } finally {
    await Promise.all([first.close(), second.close()]);
  }
});
test("denies unauthenticated and incorrect tokens before DNS, and denies HTTP forwarding", async () => {
  let calls = 0;
  await withProxy(
    {
      allowedHosts: ["example.com"],
      resolver: async () => {
        calls++;
        return [];
      },
    },
    async (proxy) => {
      assert.match(
        await exchange(proxy.url, "example.com:443", { authorization: "" }),
        /Proxy-Authenticate: Basic realm="local-media"/,
      );
      assert.match(
        await exchange(proxy.url, "example.com:443", {
          authorization: "Basic invalid",
        }),
        / 407 /,
      );
      assert.match(
        await exchange(proxy.url, "https://example.com/", { method: "GET" }),
        / 405 /,
      );
    },
  );
  assert.equal(calls, 0);
});
test("rejects literal IP, userinfo, bad ports, malformed authorities and suffix spoofing", async () => {
  let calls = 0;
  await withProxy(
    {
      allowedHosts: ["example.com"],
      allowedSuffixes: ["allowed.example"],
      resolver: async () => {
        calls++;
        return [];
      },
    },
    async (proxy) => {
      for (const authority of [
        "127.0.0.1:443",
        "[::1]:443",
        "user@example.com:443",
        "example.com:80",
        "example.com:0443",
        "https://example.com:443",
        "example.com:443/path",
        "evilallowed.example:443",
        "allowed.example.evil.com:443",
        "example.com.:443",
      ])
        assert.match(
          await exchange(proxy.url, authority),
          / 403 | 400 /,
          authority,
        );
    },
  );
  assert.equal(calls, 0);
});
test("rejects any unsafe DNS result including mapped private IPs and mixed answers", async () => {
  for (const addresses of [
    [{ address: "127.0.0.1", family: 4 }],
    [{ address: "::ffff:127.0.0.1", family: 6 }],
    [
      { address: "8.8.8.8", family: 4 },
      { address: "10.0.0.1", family: 4 },
    ],
    [],
  ]) {
    await withProxy(
      { allowedHosts: ["example.com"], resolver: async () => addresses },
      async (proxy) =>
        assert.match(await exchange(proxy.url, "example.com:443"), / 403 /),
    );
  }
});
test("accepts exact and dotted suffix boundaries and resolves each CONNECT independently", async () => {
  const hosts = [];
  await withProxy(
    {
      allowedSuffixes: ["allowed.example"],
      resolver: async (host) => {
        hosts.push(host);
        return [];
      },
    },
    async (proxy) => {
      for (const host of [
        "allowed.example",
        "video.allowed.example",
        "video.allowed.example",
      ])
        await exchange(proxy.url, `${host}:443`);
    },
  );
  assert.deepEqual(hosts, [
    "allowed.example",
    "video.allowed.example",
    "video.allowed.example",
  ]);
});
test("passes all validated addresses to the connector for address-family fallback", async () => {
  const addresses = [
    { address: "2606:4700:4700::1111", family: 6 },
    { address: "1.1.1.1", family: 4 },
  ];
  let attempts;
  await withProxy(
    {
      allowedHosts: ["example.com"],
      resolver: async () => addresses,
      connect: (options) => {
        assert.equal(options.autoSelectFamily, true);
        options.lookup(options.host, { all: true }, (error, results) => {
          assert.ifError(error);
          attempts = results;
        });
        const socket = new net.Socket();
        setImmediate(() => socket.emit("connect"));
        return socket;
      },
    },
    async (proxy) => {
      assert.match(await exchange(proxy.url, "example.com:443"), / 200 /);
      assert.deepEqual(attempts, addresses);
      assert.equal(proxy.metrics().connected, 1);
    },
  );
});
test("caps pending tunnels and deadline closes stalled DNS requests", async () => {
  let notify;
  const entered = new Promise((resolve) => {
    notify = resolve;
  });
  await withProxy(
    {
      allowedHosts: ["example.com"],
      maxConnections: 1,
      timeoutMs: 150,
      resolver: async () => {
        notify();
        return new Promise(() => {});
      },
    },
    async (proxy) => {
      const first = exchange(proxy.url, "example.com:443");
      await entered;
      assert.match(await exchange(proxy.url, "example.com:443"), / 503 /);
      assert.equal(await first, "");
    },
  );
});
test("rejects oversized initial tunnel bytes before DNS and close destroys pending sockets", async () => {
  let calls = 0;
  const proxy = await createEgressProxy({
    allowedHosts: ["example.com"],
    maxBytes: 4,
    resolver: async () => {
      calls++;
      return new Promise(() => {});
    },
  });
  assert.match(
    await exchange(proxy.url, "example.com:443", { body: "too many bytes" }),
    / 413 /,
  );
  assert.equal(calls, 0);
  const pending = exchange(proxy.url, "example.com:443");
  await new Promise((resolve) => setTimeout(resolve, 10));
  await proxy.close();
  assert.equal(await pending, "");
});
test("rejects invalid resource settings and wildcard host rules", async () => {
  for (const options of [
    { maxConnections: 0 },
    { maxBytes: 0 },
    { timeoutMs: 0 },
    { allowedSuffixes: ["*.example.com"] },
    { allowedHosts: ["127.0.0.1"] },
  ])
    await assert.rejects(createEgressProxy(options), TypeError);
});
