module.exports = {
  root: true,
  extends: ['expo'],
  ignorePatterns: ['node_modules/', '.expo/', 'dist/'],
  rules: {
    // Path aliases (@store, @colors, ...) are resolved by Babel and TypeScript, which this
    // rule cannot see. `npm run typecheck` covers unresolved imports instead.
    'import/no-unresolved': 'off',
    // React Native's own source is written in Flow, which this rule cannot parse.
    'import/namespace': 'off',
  },
  overrides: [
    { files: ['**/__tests__/**', '**/*.test.*'], env: { jest: true } },
  ],
};
