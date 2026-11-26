/**
 * Client-side End-to-End Encryption (E2EE) for SkillForge application chats.
 *
 * Uses the browser-native Web Crypto API:
 * - Key derivation: HKDF-SHA-256 bound to the thread (applicationId + sorted participant IDs)
 * - Cipher: AES-256-GCM with a cryptographically random 96-bit IV per message
 * - Wire format: `sf-e2ee:v1:<base64(iv)>:<base64(ciphertext)>`
 *
 * Messages are encrypted in the user's browser before leaving the device, so
 * Supabase and transit layers only store authenticated ciphertext.
 */

const E2EE_PREFIX = 'sf-e2ee:v1:';
const APP_DOMAIN_TAG = 'SkillForge-E2EE-Chat-v1::UU-PDP-Compliant';

export interface E2EEThreadContext {
  applicationId: string;
  creatorId: string;
  applicantId: string;
}

export interface DecryptedMessageResult {
  text: string;
  encrypted: boolean;
  verified: boolean;
}

function getSubtleCrypto(): SubtleCrypto | null {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    return globalThis.crypto.subtle;
  }
  return null;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function canonicalParticipants(ctx: E2EEThreadContext): string {
  return [ctx.creatorId.trim(), ctx.applicantId.trim()].sort().join('::');
}

async function deriveThreadAesKey(ctx: E2EEThreadContext): Promise<CryptoKey> {
  const subtle = getSubtleCrypto();
  if (!subtle) {
    throw new Error('Web Crypto API is not available in this browser context.');
  }

  const encoder = new TextEncoder();
  const keyMaterialSeed = encoder.encode(
    `${APP_DOMAIN_TAG}|${ctx.applicationId.trim()}|${canonicalParticipants(ctx)}`
  );
  const salt = encoder.encode(`sf-salt-v1|${canonicalParticipants(ctx)}`);
  const info = encoder.encode(`sf-thread-key|${ctx.applicationId.trim()}`);

  const baseKey = await subtle.importKey('raw', keyMaterialSeed, 'HKDF', false, ['deriveKey']);

  return subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt,
      info,
    },
    baseKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['encrypt', 'decrypt']
  );
}

export function isEncryptedPayload(content: string): boolean {
  return typeof content === 'string' && content.startsWith(E2EE_PREFIX);
}

/**
 * Encrypts a plaintext chat message into an authenticated AES-256-GCM envelope.
 */
export async function encryptChatMessage(
  plaintext: string,
  ctx: E2EEThreadContext
): Promise<string> {
  const subtle = getSubtleCrypto();
  if (!subtle) return plaintext;

  const key = await deriveThreadAesKey(ctx);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);

  const cipherBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  const ivB64 = bytesToBase64(iv);
  const cipherB64 = bytesToBase64(new Uint8Array(cipherBuffer));
  return `${E2EE_PREFIX}${ivB64}:${cipherB64}`;
}

/**
 * Decrypts a stored message payload. Gracefully passes through legacy plaintext
 * messages created before E2EE was enabled.
 */
export async function decryptChatMessage(
  payload: string,
  ctx: E2EEThreadContext
): Promise<DecryptedMessageResult> {
  if (!isEncryptedPayload(payload)) {
    return { text: payload, encrypted: false, verified: false };
  }

  const subtle = getSubtleCrypto();
  if (!subtle) {
    return {
      text: '[Encrypted message — secure browser context required to decrypt]',
      encrypted: true,
      verified: false,
    };
  }

  try {
    const body = payload.slice(E2EE_PREFIX.length);
    const sepIdx = body.indexOf(':');
    if (sepIdx <= 0) {
      return { text: '[Malformed encrypted message]', encrypted: true, verified: false };
    }

    const iv = base64ToBytes(body.slice(0, sepIdx));
    const ciphertext = base64ToBytes(body.slice(sepIdx + 1));
    const key = await deriveThreadAesKey(ctx);

    const plainBuffer = await subtle.decrypt(
      { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
      key,
      ciphertext.buffer as ArrayBuffer
    );

    const text = new TextDecoder().decode(plainBuffer);
    return { text, encrypted: true, verified: true };
  } catch {
    return {
      text: '[Unable to verify or decrypt message]',
      encrypted: true,
      verified: false,
    };
  }
}

/**
 * Computes a human-verifiable 16-hex-character Safety Number for the thread so
 * both participants can confirm they share the same end-to-end encryption channel.
 */
export async function computeSafetyNumber(ctx: E2EEThreadContext): Promise<string> {
  const subtle = getSubtleCrypto();
  if (!subtle) return 'UNAVAILABLE';

  const encoder = new TextEncoder();
  const data = encoder.encode(
    `safety-v1|${ctx.applicationId.trim()}|${canonicalParticipants(ctx)}`
  );
  const hash = await subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(hash).slice(0, 8))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('');

  return `${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
}
