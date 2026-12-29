export const SESSION_STORAGE_KEY = 'cart_optimizer_session_v1';
export const SESSION_VERSION = 1;
// Keep serialized image safely below typical ~5 MB sessionStorage quotas (base64 adds ~33% overhead).
export const MAX_PERSISTED_IMAGE_BYTES = 3 * 1024 * 1024;

const VALID_SOURCE_MODES = new Set(['screenshot', 'manual', 'demo', null]);

function canUseSessionStorage() {
  try {
    return typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve(null);
      return;
    }
    if (file.size > MAX_PERSISTED_IMAGE_BYTES) {
      resolve(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => reject(new Error('Failed to read screenshot for session storage.'));
    reader.readAsDataURL(file);
  });
}

export function dataUrlToFile(dataUrl, name = 'cart-screenshot.png', type = 'image/png') {
  try {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return null;
    }
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return null;
    const header = dataUrl.slice(0, commaIdx);
    const mimeMatch = header.match(/data:(image\/(?:png|jpeg))/i);
    const resolvedType = mimeMatch ? mimeMatch[1].toLowerCase() : type;
    const base64 = dataUrl.slice(commaIdx + 1);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], name, { type: resolvedType });
  } catch {
    return null;
  }
}

export function loadCartSession() {
  if (!canUseSessionStorage()) return null;

  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== SESSION_VERSION) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    if (!VALID_SOURCE_MODES.has(parsed.sourceMode ?? null)) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    return {
      version: SESSION_VERSION,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : null,
      showReview: Boolean(parsed.showReview),
      sourceMode: parsed.sourceMode ?? null,
      hasExtractedCurrentFile: Boolean(parsed.hasExtractedCurrentFile),
      fieldWarnings: Array.isArray(parsed.fieldWarnings) ? parsed.fieldWarnings : [],
      extractedNullFields: Array.isArray(parsed.extractedNullFields)
        ? parsed.extractedNullFields.filter((k) => typeof k === 'string')
        : [],
      primaryFeeKeys: Array.isArray(parsed.primaryFeeKeys)
        ? parsed.primaryFeeKeys.filter((k) => typeof k === 'string')
        : [],
      detectedOfferKeys: Array.isArray(parsed.detectedOfferKeys)
        ? parsed.detectedOfferKeys.filter((k) => typeof k === 'string')
        : [],
      formFields:
        parsed.formFields && typeof parsed.formFields === 'object' ? parsed.formFields : null,
      confirmations:
        parsed.confirmations && typeof parsed.confirmations === 'object'
          ? parsed.confirmations
          : null,
      optimization:
        parsed.optimization && typeof parsed.optimization === 'object' ? parsed.optimization : null,
      selectedScenarioId:
        typeof parsed.selectedScenarioId === 'string' ? parsed.selectedScenarioId : null,
      screenshot:
        parsed.screenshot &&
        typeof parsed.screenshot === 'object' &&
        typeof parsed.screenshot.dataUrl === 'string' &&
        parsed.screenshot.dataUrl.startsWith('data:image/')
          ? {
              name: String(parsed.screenshot.name || 'cart-screenshot.png'),
              type: String(parsed.screenshot.type || 'image/png'),
              size: Number(parsed.screenshot.size) || 0,
              dataUrl: parsed.screenshot.dataUrl,
            }
          : null,
      imageOmitted: Boolean(parsed.imageOmitted),
    };
  } catch {
    try {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    return null;
  }
}

export function saveCartSession(state) {
  if (!canUseSessionStorage()) return { saved: false, imageSaved: false };

  const payload = {
    ...state,
    version: SESSION_VERSION,
    savedAt: Date.now(),
  };

  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
    return { saved: true, imageSaved: Boolean(payload.screenshot) };
  } catch {
    // Quota exceeded (usually due to large screenshot data URL): preserve all cart data without image.
    try {
      const fallback = { ...payload, screenshot: null, imageOmitted: true };
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(fallback));
      return { saved: true, imageSaved: false };
    } catch {
      return { saved: false, imageSaved: false };
    }
  }
}

export function clearCartSession() {
  if (!canUseSessionStorage()) return;
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
