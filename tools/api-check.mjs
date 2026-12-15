import fs from "node:fs/promises";
import http from "node:http";
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000",
  tests = [];
const check = (name, pass, detail) =>
  tests.push({ name, status: pass ? "PASS" : "FAIL", detail });
const call = (route, options = {}) => fetch(base + route, options);
for (const [name, body] of [
  ["null JSON", "null"],
  ["array JSON", "[]"],
  ["malformed JSON", "{"],
]) {
  const r = await call("/api/resolve", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
  check(name, r.status === 400, { status: r.status });
}
for (const url of [
  "",
  "file:///C:/Windows/win.ini",
  "https://localhost/x",
  "https://169.254.169.254/latest/meta-data/",
  "http://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  "https://interactive-examples.mdn.mozilla.net.evil.example/a.mp4",
]) {
  const r = await call("/api/resolve", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url }),
  });
  check("reject " + url, r.status === 400, { status: r.status });
}
const oversized = await call("/api/resolve", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ url: "x".repeat(5100) }),
});
check("body limit", oversized.status === 413);
const hostStatus = await new Promise((resolve, reject) => {
  const req = http.get(
    base + "/",
    { headers: { Host: "untrusted.example" } },
    (res) => {
      res.resume();
      resolve(res.statusCode);
    },
  );
  req.on("error", reject);
});
check("host header rejected", hostStatus === 403, { status: hostStatus });
const noType = await call("/api/resolve", { method: "POST", body: "{}" });
check("JSON content type required", noType.status === 415);
const missing = await call("/assets/missing.svg");
check("missing asset 404", missing.status === 404);
const audit = await call("/audit/raw/reference.html");
check("audit files not publicly served", audit.status === 404);
const home = await call("/");
check(
  "security response headers",
  home.headers.get("x-content-type-options") === "nosniff" &&
    home.headers
      .get("content-security-policy")
      ?.includes("frame-ancestors 'none'"),
);
const robots = await call("/robots.txt");
check("local indexing disabled", /Disallow: \/\s/.test(await robots.text()));
const routes = JSON.parse(await fs.readFile("server/catalog.json", "utf8"));
for (const item of routes) {
  const r = await call(item.path);
  check("local route " + item.path, r.status === 200, { status: r.status });
}
const report = { timestamp: new Date().toISOString(), tests };
await fs.writeFile("audit/api-results.json", JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      tests: tests.length,
      passed: tests.filter((t) => t.status === "PASS").length,
      failed: tests.filter((t) => t.status === "FAIL"),
    },
    null,
    2,
  ),
);
if (tests.some((t) => t.status === "FAIL")) process.exitCode = 1;
