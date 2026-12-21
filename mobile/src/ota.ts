import { AppState, Platform } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import hotUpdate from 'react-native-ota-hot-update';
import { API_BASE_URL } from './config';

type OtaManifestPlatform = {
  version: number;
  url: string;
  notes?: string;
};

type OtaManifest = {
  android?: OtaManifestPlatform;
  ios?: OtaManifestPlatform;
};

// Only install Android bundles from the app's own versioned release feed.
export function androidBundleUrl(update: OtaManifestPlatform) {
  if (!Number.isSafeInteger(update.version) || update.version <= 5) return null;
  const path = `/mobile-ota/android-v${update.version}.zip`;
  return update.url === path ? resolveUrl(path) : null;
}

function resolveUrl(url: string) {
  if (/^https?:\/\//i.test(url)) return url;
  const base = API_BASE_URL.replace(/\/$/, '');
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
}

/**
 * Checks the hosted OTA manifest and installs a newer JS bundle when available.
 * Only runs in release builds — Metro debug ignores OTA.
 */
export function watchForOtaUpdates() {
  if (__DEV__) return;
  let checking = false;
  let nextCheck = 0;
  const check = async () => {
    if (checking || Date.now() < nextCheck) return;
    checking = true;
    try {
      await checkForOtaUpdate();
    } finally {
      checking = false;
      nextCheck = Date.now() + 5 * 60 * 1000;
    }
  };
  void check();
  if (Platform.OS !== 'android') return;
  const listener = AppState.addEventListener('change', state => {
    if (state === 'active') void check();
  });
  return () => listener.remove();
}

export async function checkForOtaUpdate(): Promise<boolean> {

  try {
    const response = await fetch(`${API_BASE_URL.replace(/\/$/, '')}/api/mobile/ota`, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return false;

    const manifest = (await response.json()) as OtaManifest;
    const platformKey = Platform.OS === 'ios' ? 'ios' : 'android';
    const update = manifest[platformKey];
    if (!update?.url || !Number.isFinite(update.version)) return false;

    const url = platformKey === 'android' ? androidBundleUrl(update) : resolveUrl(update.url);
    if (!url) return false;
    const currentVersion = await hotUpdate.getCurrentVersion();
    if (update.version <= currentVersion) return false;

    await hotUpdate.downloadBundleUri(ReactNativeBlobUtil, url, update.version, {
      // Android default looks for *.bundle (index.android.bundle); iOS needs .jsbundle
      extensionBundle: Platform.OS === 'ios' ? '.jsbundle' : '.bundle',
      // Apply immediately after the bundle is staged. Android previously kept
      // showing the old bundle because this was false and the app was not
      // actually restarted after download.
      restartAfterInstall: true,
      restartDelay: 400,
      metadata: {
        notes: update.notes || '',
        platform: platformKey,
      },
      updateFail: message => {
        console.warn('[ota] update failed', message);
      },
    });
    return true;
  } catch (error) {
    console.warn('[ota] check failed', error);
    return false;
  }
}

export async function getOtaUpdateStatus() {
  try {
    const response = await fetch(`${API_BASE_URL.replace(/\/$/, '')}/api/mobile/ota`, { headers: { Accept: 'application/json' } });
    const manifest = (await response.json()) as OtaManifest;
    const latest = manifest.android?.version || 0;
    const current = await hotUpdate.getCurrentVersion();
    return { latest, current, available: latest > current };
  } catch {
    return { latest: 0, current: 0, available: false };
  }
}
