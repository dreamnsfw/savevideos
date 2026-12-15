import http from "node:http";
import net from "node:net";
import dns from "node:dns/promises";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { isPublicAddress } from "./security.js";

const HOST_PATTERN =
  /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
function normalizeRules(values) {
  return [...(values || [])].map((value) => {
    if (
      typeof value !== "string" ||
      !HOST_PATTERN.test(value.toLowerCase()) ||
      net.isIP(value)
    )
      throw new TypeError("Invalid egress host rule.");
    return value.toLowerCase();
  });
}
export async function createEgressProxy({
  allowedHosts = [],
  allowedSuffixes = [],
  timeoutMs = 30_000,
  maxBytes = 16 * 1024 * 1024,
  maxConnections = 8,
  resolver = dns.lookup,
} = {}) {
  const exact = new Set(normalizeRules(allowedHosts));
  const suffixes = normalizeRules(allowedSuffixes);
  if (
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs < 1 ||
    timeoutMs > 300_000 ||
    !Number.isSafeInteger(maxBytes) ||
    maxBytes < 1 ||
    maxBytes > 1024 * 1024 * 1024 ||
    !Number.isSafeInteger(maxConnections) ||
    maxConnections < 1 ||
    maxConnections > 128
  )
    throw new TypeError("Invalid egress resource limit.");
  const username = "proxy";
  const secret = randomBytes(32).toString("hex");
  const expected = Buffer.from(
    `Basic ${Buffer.from(`${username}:${secret}`).toString("base64")}`,
  );
  const sockets = new Set();
  const clients = new Set();
  let active = 0,
    closing = false;
  const deny = (socket, status = 403) => {
    if (!socket.destroyed)
      socket.end(
        `HTTP/1.1 ${status} Rejected\r\n${status === 407 ? 'Proxy-Authenticate: Basic realm="local-media"\r\n' : ""}Connection: close\r\nContent-Length: 0\r\n\r\n`,
        () => socket.destroy(),
      );
  };
  const server = http.createServer(
    {
      maxHeaderSize: 8192,
      requestTimeout: timeoutMs,
      headersTimeout: timeoutMs,
    },
    (_request, response) => {
      response.writeHead(405, { Connection: "close", "Content-Length": "0" });
      response.end();
    },
  );
  server.on("connection", (socket) => {
    socket.on("error", () => {});
    if (closing || clients.size >= maxConnections) {
      deny(socket, 503);
      return;
    }
    sockets.add(socket);
    clients.add(socket);
    const timer = setTimeout(() => socket.destroy(), timeoutMs);
    timer.unref();
    socket.once("close", () => {
      clearTimeout(timer);
      sockets.delete(socket);
      clients.delete(socket);
    });
  });
  server.on("clientError", (_error, socket) => deny(socket, 400));
  server.on("connect", async (request, client, head) => {
    const supplied = Buffer.from(request.headers["proxy-authorization"] || "");
    if (
      supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected)
    )
      return deny(client, 407);
    const authority = request.url || "";
    const match = /^([^:]+):443$/.exec(authority);
    const host = match?.[1]?.toLowerCase();
    if (
      !host ||
      !HOST_PATTERN.test(host) ||
      net.isIP(host) ||
      !(
        exact.has(host) ||
        suffixes.some(
          (suffix) => host === suffix || host.endsWith(`.${suffix}`),
        )
      )
    )
      return deny(client);
    if (head.length > maxBytes) return deny(client, 413);
    if (closing || active >= maxConnections) return deny(client, 503);
    active++;
    let released = false,
      upstream;
    const release = () => {
      if (!released) {
        released = true;
        active--;
      }
      upstream?.destroy();
    };
    client.once("close", release);
    try {
      const addresses = await resolver(host, { all: true, verbatim: true });
      if (client.destroyed || closing) return;
      if (
        !Array.isArray(addresses) ||
        !addresses.length ||
        addresses.some(
          (item) =>
            !net.isIP(item.address) ||
            !isPublicAddress(item.address) ||
            net.isIP(item.address) !== item.family,
        )
      ) {
        deny(client);
        return;
      }
      const selected = addresses[0];
      // Numeric address pins the validated DNS result. The TLS client still verifies
      // the original host through its own SNI and certificate validation.
      upstream = net.connect({
        host: selected.address,
        family: selected.family,
        port: 443,
      });
      sockets.add(upstream);
      upstream.on("error", () => {
        deny(client, 502);
        upstream.destroy();
      });
      upstream.once("close", () => {
        sockets.delete(upstream);
        client.destroy();
      });
      let transferred = head.length;
      const count = (chunk) => {
        transferred += chunk.length;
        if (transferred > maxBytes) {
          client.destroy();
          upstream.destroy();
        }
      };
      client.on("data", count);
      upstream.on("data", count);
      upstream.once("connect", () => {
        if (client.destroyed || transferred > maxBytes) {
          upstream.destroy();
          return;
        }
        client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
        if (head.length) upstream.write(head);
        client.pipe(upstream);
        upstream.pipe(client);
      });
    } catch {
      deny(client, 502);
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  return {
    url: `http://${username}:${secret}@127.0.0.1:${address.port}`,
    close: async () => {
      if (closing) return;
      closing = true;
      const stopped = new Promise((resolve) => server.close(resolve));
      for (const socket of sockets) socket.destroy();
      await stopped;
    },
  };
}
