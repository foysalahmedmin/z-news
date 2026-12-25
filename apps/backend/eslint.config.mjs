import js from '@eslint/js';
import configPrettier from 'eslint-config-prettier';
import prettier from 'eslint-plugin-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// The layers of the AI worker. Dependencies point inwards only, so an adapter can be
// replaced without touching the rules, the services or the graph.
const layer = (folder, forbidden) => ({
  files: [`src/${folder}/**/*.ts`],
  ignores: ['**/__tests__/**'],
  rules: {
    'no-restricted-imports': [
      'error',
      { patterns: [{ group: forbidden, message: 'Not from this layer.' }] },
    ],
  },
});
const folders = (...names) => names.map((name) => `**/${name}/**`);
const OUTSIDE = ['**/modules/**', '**/config/**', 'mongoose', 'mongodb'];
const LIBRARIES = ['@langchain/**', 'undici', 'jsdom', '@mozilla/**'];

const aiLayers = [
  layer('ai/domain', [
    ...OUTSIDE,
    ...LIBRARIES,
    ...folders('ports', 'services', 'graph', 'scheduler', 'adapters'),
  ]),
  layer('ai/ports', [
    ...OUTSIDE,
    ...LIBRARIES,
    ...folders('services', 'graph', 'scheduler', 'adapters'),
  ]),
  layer('ai/services', [
    ...OUTSIDE,
    ...LIBRARIES,
    ...folders('graph', 'scheduler', 'adapters'),
  ]),
  layer('ai/graph', [...OUTSIDE, ...folders('scheduler', 'adapters')]),
  layer('ai/scheduler', [
    ...OUTSIDE,
    ...LIBRARIES,
    ...folders('services', 'graph', 'adapters'),
  ]),
  layer('ai/adapters', folders('services', 'graph', 'scheduler')),
  // The API shares only the plain rules with the worker: it never fetches or runs a graph.
  layer('modules/ai-*', folders('services', 'graph', 'scheduler', 'adapters')),
];

export default [
  {
    ignores: ['dist/**', 'node_modules/**', 'coverage/**', 'jest.config.ts'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: {
        project: ['./tsconfig.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      globals: {
        ...globals.node,
      },
    },
    plugins: {
      prettier,
    },
    rules: {
      'no-unused-vars': 'off',
      'no-console': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      'prettier/prettier': 'error',
    },
  },
  {
    files: ['**/*.test.ts', '**/__tests__/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  ...aiLayers,
  configPrettier,
];
