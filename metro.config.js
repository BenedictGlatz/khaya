// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Fix lodash module resolution issue with react-native-calendars
config.resolver.extraNodeModules = {
    ...config.resolver.extraNodeModules,
};

// Ensure lodash internal modules are resolved correctly
config.resolver.resolveRequest = (context, moduleName, platform) => {
    // Handle internal lodash imports like './_isPrototype'
    if (moduleName.startsWith('./') && context.originModulePath && context.originModulePath.includes('node_modules/lodash')) {
        // Let the default resolver handle it
        return context.resolveRequest(context, moduleName, platform);
    }
    return context.resolveRequest(context, moduleName, platform);
};

// The web tests' build contains a page the app does not (App.tsx, ADR 0078). Metro keeps transformed files with
// the variable's value already in them, so each kind of build needs a cache of its own, or one would get the other's.
if (process.env.EXPO_PUBLIC_TREE_LAB === '1') config.cacheVersion = `${config.cacheVersion ?? ''}-tree-lab`;

module.exports = config;
