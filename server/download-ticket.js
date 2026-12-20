import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";

const version = "v2";
const aad = Buffer.from("savevideos-download-ticket-v2");
const secret = process.env.DOWNLOAD_TICKET_SECRET?.trim();
if (process.env.VERCEL === "1" && process.env.RUNTIME_DIR && !secret)
  throw new Error("Configure DOWNLOAD_TICKET_SECRET for this deployment.");
const serverKey = secret || randomBytes(32);

function keyFor(owner) {
  if (!/^[a-f0-9]{64}$/.test(owner || ""))
    throw new Error("A valid download session is required.");
  return createHmac("sha256", serverKey)
    .update("savevideos:")
    .update(owner)
    .digest();
}

export function createDownloadTicket({
  owner,
  expires,
  maxBytes,
  format,
  inputUrl,
  page,
}) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor(owner), nonce);
  cipher.setAAD(aad);
  const portableFormat = Object.fromEntries(
    Object.entries(format).filter(([name]) => name !== "localFile"),
  );
  const payload = Buffer.from(
    JSON.stringify({
      owner,
      expires,
      maxBytes,
      format: portableFormat,
      inputUrl,
      page,
    }),
  );
  const encrypted = Buffer.concat([
    cipher.update(deflateRawSync(payload)),
    cipher.final(),
  ]);
  return [
    version,
    nonce.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

export function readDownloadTicket(ticket, owner, now = Date.now()) {
  if (typeof ticket !== "string" || ticket.length > 24000) return null;
  const [v, nonceText, tagText, dataText, extra] = ticket.split(".");
  if (v !== version || !nonceText || !tagText || !dataText || extra)
    return null;
  try {
    const nonce = Buffer.from(nonceText, "base64url");
    const tag = Buffer.from(tagText, "base64url");
    const encrypted = Buffer.from(dataText, "base64url");
    if (
      nonce.toString("base64url") !== nonceText ||
      tag.toString("base64url") !== tagText ||
      encrypted.toString("base64url") !== dataText ||
      nonce.length !== 12 ||
      tag.length !== 16 ||
      !encrypted.length
    )
      return null;
    const decipher = createDecipheriv("aes-256-gcm", keyFor(owner), nonce);
    decipher.setAAD(aad);
    decipher.setAuthTag(tag);
    const compressed = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    const payload = JSON.parse(
      inflateRawSync(compressed, { maxOutputLength: 65536 }),
    );
    if (
      payload.owner !== owner ||
      !Number.isFinite(payload.expires) ||
      payload.expires <= now ||
      payload.expires > now + 6 * 60 * 1000 ||
      !Number.isSafeInteger(payload.maxBytes) ||
      !payload.format ||
      typeof payload.format.id !== "string" ||
      typeof payload.format.extension !== "string" ||
      (payload.inputUrl !== undefined &&
        (typeof payload.inputUrl !== "string" ||
          !/^https:\/\//i.test(payload.inputUrl))) ||
      (payload.page !== undefined && typeof payload.page !== "string")
    )
      return null;
    return payload;
  } catch {
    return null;
  }
}
