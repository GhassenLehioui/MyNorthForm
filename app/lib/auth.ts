// src/app/lib/auth.ts
// Outils de création et de vérification d'une session signée (HMAC)
// Compatible Node.js et Edge Runtime (Web Crypto API uniquement)

const encoder = new TextEncoder();
const decoder = new TextDecoder();

// Durée de session : 8 heures
const SESSION_DURATION_SECONDS = 60 * 60 * 8;

async function getKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    {
      name: "HMAC",
      hash: "SHA-256",
    },
    false,
    ["sign", "verify"]
  );
}

function toBase64Url(data: ArrayBuffer | Uint8Array): string {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);

  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(base64url: string): Uint8Array {
  let base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");

  while (base64.length % 4 !== 0) {
    base64 += "=";
  }

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

export async function createSessionToken(secret: string): Promise<string> {
  const payload = JSON.stringify({
    exp: Date.now() + SESSION_DURATION_SECONDS * 1000,
  });

  const payloadB64 = toBase64Url(encoder.encode(payload));

  const key = await getKey(secret);

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payloadB64)
  );

  return `${payloadB64}.${toBase64Url(signature)}`;
}

export async function verifySessionToken(
  token: string | null | undefined,
  secret: string
): Promise<boolean> {
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payloadB64, sigB64] = parts;

  try {
    const key = await getKey(secret);

    const signatureBytes = fromBase64Url(sigB64);

    const signature = new Uint8Array(signatureBytes).buffer;

    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      signature,
      encoder.encode(payloadB64)
    );

    if (!isValid) {
      return false;
    }

    const payload = JSON.parse(
      decoder.decode(fromBase64Url(payloadB64))
    ) as { exp: number };

    if (
      typeof payload.exp !== "number" ||
      Date.now() > payload.exp
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export const SESSION_COOKIE_NAME = "admin_session";
export const SESSION_MAX_AGE = SESSION_DURATION_SECONDS;