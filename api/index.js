import handler from "../server/index.js";

export default function vercelHandler(req, res) {
  const originalUrl = new URL(req.url || "/", "https://vercel.invalid");
  const routedPath = originalUrl.searchParams.get("__path");
  if (routedPath) {
    originalUrl.searchParams.delete("__path");
    req.url = `${routedPath}${originalUrl.search}`;
  }
  return handler(req, res);
}
