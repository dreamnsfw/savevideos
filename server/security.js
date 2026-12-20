import dns from "node:dns/promises";
import ipaddr from "ipaddr.js";

export const DEFAULT_ALLOWED_HOSTS = [
  "interactive-examples.mdn.mozilla.net",
  "media.w3.org",
];
export class MediaError extends Error {
  constructor(message, status = 400, code) {
    super(message);
    this.name = "MediaError";
    this.status = status;
    if (code) this.code = code;
  }
}
export function sourceVerificationError(source) {
  return new MediaError(
    `${source} requires verification for requests from this server. Open the video on the original site.`,
    503,
    "SOURCE_VERIFICATION",
  );
}
export function requiresSourceVerification(diagnostic) {
  return /captcha|confirm you.re not a bot|verification challenge/i.test(
    diagnostic,
  );
}
export function isPublicAddress(address) {
  try {
    let parsed = ipaddr.parse(address);
    if (parsed.kind() === "ipv6" && parsed.isIPv4MappedAddress())
      parsed = parsed.toIPv4Address();
    return parsed.range() === "unicast";
  } catch {
    return false;
  }
}
export function validateMediaUrl(
  rawUrl,
  allowedHosts = DEFAULT_ALLOWED_HOSTS,
  allowedSuffixes = [],
) {
  if (typeof rawUrl !== "string" || rawUrl.length > 4096)
    throw new MediaError("Enter a valid HTTPS media URL.");
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new MediaError("Enter a valid HTTPS media URL.");
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port)
    throw new MediaError(
      "Only HTTPS URLs without credentials or custom ports are supported.",
    );
  const host = url.hostname.toLowerCase();
  const exact = Array.from(allowedHosts).some(
    (value) => String(value).trim().toLowerCase() === host,
  );
  const suffix = Array.from(allowedSuffixes).some((value) => {
    const domain = String(value).trim().toLowerCase();
    return (
      /^[a-z0-9]+(?:[.-][a-z0-9]+)*\.[a-z]{2,}$/.test(domain) &&
      (host === domain || host.endsWith("." + domain))
    );
  });
  if (!exact && !suffix)
    throw new MediaError(
      "This media host is not enabled. Social platform extraction requires an authorized integration.",
    );
  if (ipaddr.isValid(host.replace(/^\[|\]$/g, "")))
    throw new MediaError("IP address URLs are not supported.");
  url.hash = "";
  return url;
}
export async function resolveMediaTarget(
  rawUrl,
  {
    allowedHosts = DEFAULT_ALLOWED_HOSTS,
    allowedSuffixes = [],
    resolver = dns.lookup,
  } = {},
) {
  const url = validateMediaUrl(rawUrl, allowedHosts, allowedSuffixes);
  const addresses = await resolver(url.hostname, { all: true, verbatim: true });
  if (
    !addresses.length ||
    addresses.some((item) => !isPublicAddress(item.address))
  )
    throw new MediaError(
      "The media host resolves to an unsafe network address.",
    );
  // The socket must use this lookup, never perform another DNS lookup after validation.
  const pinnedLookup = (_hostname, options, callback) => {
    if (typeof options === "function") {
      callback = options;
      options = {};
    }
    const family = typeof options === "number" ? options : options?.family;
    const candidates = addresses.filter(
      (item) => !family || item.family === family,
    );
    if (!candidates.length)
      return callback(
        new MediaError("No approved address for this connection."),
      );
    if (options?.all) callback(null, candidates);
    else callback(null, candidates[0].address, candidates[0].family);
  };
  return { url, lookup: pinnedLookup };
}
