module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      'react-native-reanimated/plugin',
      [
        'module-resolver',
        {
          root: ['./src'],
          alias: {
            '@src': './src',
            '@store': './src/store',
            '@components': './src/components',
            '@routes': './src/routes',
            '@stacks': './src/stacks',
            '@library': './src/library',
            '@config': './src/config',
            '@utils': './src/utils',
            '@assets': './assets',
            '@colors': './src/colors',
            '@fonts': './src/fonts',
          },
        },
      ],
    ],
  };
};
