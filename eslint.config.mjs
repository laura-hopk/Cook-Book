import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'index.html', 'server.js', '*.test.ts']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
