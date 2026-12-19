import ember from '@gossi/config-eslint/ember';
import oxlintMigration from '@gossi/config-eslint/oxlint-migration';
import { configs as storybook } from 'eslint-plugin-storybook';
import { defineConfig } from 'eslint/config';

export default defineConfig([
  {
    ignores: ['lib/']
  },
  ...oxlintMigration,
  {
    name: 'ember/gjs',
    files: ['**/*.gjs'],
    extends: [ember(import.meta.dirname)]
  },
  {
    name: 'ember/gts',
    files: ['**/*.gts'],
    extends: [ember(import.meta.dirname)],
    rules: {
      'unicorn/consistent-function-scoping': 'off',
      '@typescript-eslint/no-redundant-type-constituents': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off'
    }
  },
  {
    files: ['tests/**/*-test.gts'],
    rules: {
      'unicorn/prefer-dom-node-dataset': 'off'
    }
  },
  {
    // story templates receive `args` as their context,
    // inline styles set story dimensions on purpose
    files: ['src/**/*.stories.gts'],
    rules: {
      'ember/template-no-args-paths': 'off',
      'ember/template-no-inline-styles': 'off'
    }
  },
  ...storybook['flat/recommended'],
  ...storybook['flat/csf']
]);
