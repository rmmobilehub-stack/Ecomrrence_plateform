const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  // Shared storefront delivery rules are also used by the order API.
  watchFolders: [require('path').resolve(__dirname, '../lib')],
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
