import crypto from "crypto";

const TELEGRAM_LINK_TTL_SECONDS = 10 * 60; // 10 minutes
const SIGNATURE_LENGTH = 24; // base64url chars (144 bits of HMAC-SHA256)

function getSigningSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error(
      "Missing required environment variable: NEXTAUTH_SECRET must be set for Telegram account linking."
    );
  }
  return secret;
}

/**
 * Generates a short-lived HMAC-SHA256 signed payload for Telegram deep-linking.
 * Format: `<userId>_<expBase36>_<sig24>` — strictly matches Telegram's `[A-Za-z0-9_-]`
 * character set and stays under the 64-character `start` parameter limit.
 */
export function createTelegramLinkToken(userId: string): string {
  const cleanUserId = userId.trim();
  if (!cleanUserId || !/^[A-Za-z0-9-]+$/.test(cleanUserId)) {
    throw new Error("معرف المستخدم غير صالح لإنشاء رمز الربط.");
  }

  const expSec = Math.floor(Date.now() / 1000) + TELEGRAM_LINK_TTL_SECONDS;
  const expEncoded = expSec.toString(36);
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`tg-link:${cleanUserId}:${expSec}`)
    .digest("base64url")
    .slice(0, SIGNATURE_LENGTH);

  return `${cleanUserId}_${expEncoded}_${sig}`;
}

/**
 * Verifies a Telegram deep-link token's HMAC-SHA256 signature and expiration window.
 */
export function verifyTelegramLinkToken(
  rawToken?: string | null
): { valid: true; userId: string } | { valid: false; reason: "INVALID" | "EXPIRED" } {
  if (!rawToken || typeof rawToken !== "string") {
    return { valid: false, reason: "INVALID" };
  }

  const parts = rawToken.trim().split("_");
  if (parts.length !== 3) {
    return { valid: false, reason: "INVALID" };
  }

  const [userId, expEncoded, providedSig] = parts;
  if (
    !userId ||
    !expEncoded ||
    !providedSig ||
    !/^[A-Za-z0-9-]+$/.test(userId) ||
    !/^[0-9a-z]+$/.test(expEncoded)
  ) {
    return { valid: false, reason: "INVALID" };
  }

  const expSec = Number.parseInt(expEncoded, 36);
  if (!Number.isFinite(expSec) || expSec <= 0) {
    return { valid: false, reason: "INVALID" };
  }

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`tg-link:${userId}:${expSec}`)
    .digest("base64url")
    .slice(0, SIGNATURE_LENGTH);

  const expectedBuf = Buffer.from(expectedSig, "utf8");
  const providedBuf = Buffer.from(providedSig, "utf8");

  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return { valid: false, reason: "INVALID" };
  }

  if (expSec * 1000 < Date.now()) {
    return { valid: false, reason: "EXPIRED" };
  }

  return { valid: true, userId };
}
