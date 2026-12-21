import { androidBundleUrl } from '../src/ota';
import { API_BASE_URL } from '../src/config';

jest.mock('react-native-blob-util', () => ({}));
jest.mock('react-native-ota-hot-update', () => ({}));

test('Android only accepts matching versioned packages on the store host', () => {
  const url = '/mobile-ota/android-v6.zip';
  expect(androidBundleUrl({ version: 6, url })).toBe(API_BASE_URL + url);
  expect(androidBundleUrl({ version: 5, url: '/mobile-ota/android-v5.zip' })).toBeNull();
  expect(androidBundleUrl({ version: 7, url })).toBeNull();
  expect(androidBundleUrl({ version: 6, url: 'https://example.com' + url })).toBeNull();
  expect(androidBundleUrl({ version: 6.5, url: '/mobile-ota/android-v6.5.zip' })).toBeNull();
});
