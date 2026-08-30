// Expo works without a Babel config, but path aliases need one. The aliases
// keep imports readable now that modules sit inside feature folders — without
// them a screen reaching the storage layer writes '../../../core/storage'.
//
// Every alias added here must be mirrored in the `moduleNameMapper` block in
// package.json, or Jest will fail to resolve what Metro resolves fine.
module.exports = function (api) {
    api.cache(true);
    return {
        presets: ['babel-preset-expo'],
        plugins: [
            [
                'module-resolver',
                {
                    root: ['./src'],
                    alias: {
                        '@core': './src/core',
                        '@shared': './src/shared',
                        '@features': './src/features',
                        '@theme': './src/theme',
                        '@i18n': './src/i18n',
                        '@data': './src/data',
                        '@navigation': './src/navigation',
                    },
                    extensions: ['.js', '.jsx', '.json'],
                },
            ],
        ],
    };
};
