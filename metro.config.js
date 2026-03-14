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

module.exports = config;
