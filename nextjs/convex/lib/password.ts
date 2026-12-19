const PASSWORD_ITERATIONS = 600_000;
const HASH_PREFIX = "pbkdf2-sha256";

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function fromHex(value: string) {
  if (!/^(?:[0-9a-f]{2})+$/i.test(value)) return null;
  return new Uint8Array(value.match(/.{2}/g)!.map((byte) => Number.parseInt(byte, 16)));
}

function safeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let index = 0; index < left.length; index++) diff |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return diff === 0;
}

async function derive(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const saltBuffer = new ArrayBuffer(salt.byteLength);
  new Uint8Array(saltBuffer).set(salt);
  return new Uint8Array(await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: saltBuffer, iterations },
    key,
    256,
  ));
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const digest = await derive(password, salt, PASSWORD_ITERATIONS);
  return `${HASH_PREFIX}$${PASSWORD_ITERATIONS}$${toHex(salt)}$${toHex(digest)}`;
}

export const DUMMY_PASSWORD_HASH = `${HASH_PREFIX}$${PASSWORD_ITERATIONS}$${"00".repeat(16)}$${"00".repeat(32)}`;

/** Plaintext and old SHA-256 credentials are accepted only for one-time migration. */
export async function verifyPassword(stored: string, input: string) {
  if (stored.startsWith(`${HASH_PREFIX}$`)) {
    const [, iterationText, saltText, digestText] = stored.split("$");
    const iterations = Number(iterationText);
    const salt = fromHex(saltText || "");
    const expected = fromHex(digestText || "");
    if (!Number.isSafeInteger(iterations) || iterations < 100_000 || iterations > 1_000_000 || !salt || !expected) {
      return { valid: false, needsRehash: false };
    }
    const actual = await derive(input, salt, iterations);
    return { valid: safeEqual(toHex(actual), toHex(expected)), needsRehash: false };
  }

  if (stored.startsWith("sha256:")) {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input)));
    return { valid: safeEqual(stored.slice(7), toHex(digest)), needsRehash: true };
  }

  return { valid: safeEqual(stored, input), needsRehash: true };
}
