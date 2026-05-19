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
            '@': './src',
            '@components': './src/components',
            '@screens': './src/screens',
            '@redux': './src/redux',
            '@theme': './src/theme',
            '@constants': './src/constants',
            '@hooks': './src/hooks',
          },
        },
      ],
    ],
  };
};
