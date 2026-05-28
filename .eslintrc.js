module.exports = {
  root: true,
  extends: '@react-native',
  ignorePatterns: ['server/', 'android/', 'ios/', 'node_modules/'],
  rules: {
    '@typescript-eslint/no-unused-vars': [
      'warn',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
    ],
    'react-hooks/exhaustive-deps': 'warn',
    'no-void': 'off',
  },
};
