
const STORAGE_PREFIX = 'adnu:pending-listing-submission';
const MAX_PENDING_KEYS = 50;

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const toHex = (buffer) =>
  Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

async function hashBytes(value) {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', value);
  return toHex(digest);
}

async function hashText(value) {
  return hashBytes(new TextEncoder().encode(value));
}

export async function getListingSubmissionKey(scope, fields, files = []) {
  if (!['home', 'profile'].includes(scope)) {
    throw new Error('Invalid listing submission scope.');
  }

  if (!globalThis.crypto?.subtle || !globalThis.crypto?.randomUUID) {
    throw new Error(
      'Secure browser cryptography is unavailable. Please use HTTPS or localhost.'
    );
  }

  const imageFingerprints = await Promise.all(
    Array.from(files).map(async (file) => ({
      hash: await hashBytes(await file.arrayBuffer()),
      type: file.type || '',
    }))
  );

  const fingerprint = await hashText(
    JSON.stringify({
      fields,
      images: imageFingerprints,
    })
  );

  const storageKey = `${STORAGE_PREFIX}:${scope}`;
  let pendingEntries = [];

  try {
    const stored = sessionStorage.getItem(storageKey);
    const parsed = stored ? JSON.parse(stored) : [];

    // Support the previous single-entry storage format.
    if (Array.isArray(parsed)) {
      pendingEntries = parsed;
    } else if (parsed?.fingerprint && parsed?.key) {
      pendingEntries = [parsed];
    }
  } catch {
    throw new Error(
      'Session storage is unavailable or unreadable. Please enable browser storage and try again.'
    );
  }

  const existing = pendingEntries.find(
    (entry) =>
      entry?.fingerprint === fingerprint &&
      UUID_V4_PATTERN.test(entry?.key || '')
  );

  if (existing) {
    return existing.key;
  }

  const submissionKey = globalThis.crypto.randomUUID();

  pendingEntries = [
    ...pendingEntries.filter(
      (entry) =>
        entry?.fingerprint &&
        UUID_V4_PATTERN.test(entry?.key || '')
    ),
    {
      fingerprint,
      key: submissionKey,
    },
  ].slice(-MAX_PENDING_KEYS);

  try {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify(pendingEntries)
    );
  } catch {
    throw new Error(
      'Could not safely save your submission key in this browser. Please enable session storage and try again.'
    );
  }

  return submissionKey;
}

export function clearListingSubmissionKey(scope, submissionKey) {
  if (!['home', 'profile'].includes(scope)) return;

  const storageKey = `${STORAGE_PREFIX}:${scope}`;

  try {
    if (!submissionKey) {
      sessionStorage.removeItem(storageKey);
      return;
    }

    const stored = sessionStorage.getItem(storageKey);
    if (!stored) return;

    const parsed = JSON.parse(stored);
    const entries = Array.isArray(parsed)
      ? parsed
      : parsed?.key
        ? [parsed]
        : [];

    const remaining = entries.filter(
      (entry) => entry?.key !== submissionKey
    );

    if (remaining.length > 0) {
      sessionStorage.setItem(storageKey, JSON.stringify(remaining));
    } else {
      sessionStorage.removeItem(storageKey);
    }
  } catch {
    // Cleanup is best-effort; a successful server response stays successful.
  }
}
