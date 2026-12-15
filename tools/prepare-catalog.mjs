import fs from "node:fs/promises";
const details = JSON.parse(
  await fs.readFile("audit/raw/page-details.json", "utf8"),
);
const inspections = JSON.parse(
  await fs.readFile("audit/raw/route-inspections.json", "utf8"),
);
const routes = new Map();
for (const link of details.links) {
  const u = new URL(link.href);
  if (u.origin !== "https://en1.savefrom.net") continue;
  const record = inspections.find(
    (r) => new URL(r.url).pathname === u.pathname,
  );
  if (!routes.has(u.pathname))
    routes.set(u.pathname, {
      path: u.pathname,
      label: link.text || "Video downloader",
      heading: record?.heading || link.text,
      referenceTitle: record?.title || details.title,
      referenceStatus: record?.status || 200,
    });
}
await fs.writeFile(
  "server/catalog.json",
  JSON.stringify([...routes.values()], null, 2),
);
console.log("Prepared", routes.size, "discovered routes");
