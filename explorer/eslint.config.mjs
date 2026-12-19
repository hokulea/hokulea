import ember from '@gossi/config-eslint/ember';
import oxlintMigration from '@gossi/config-eslint/oxlint-migration';
import { configs as storybook } from 'eslint-plugin-storybook';
import { defineConfig } from 'eslint/config';

/**
 * Hybrid toolchain: oxlint + oxfmt own js, ts and json (oxlint.config.ts,
 * oxfmt.config.ts). ESLint stays only for the template-tag files .gjs and .gts,
 * which neither ox tool can parse yet, linting and formatting them (the ember
 * facade includes Prettier).
 *
 * The `files` of the gjs/gts blocks restrict everything the ember facade extends
 * (ESLint ANDs the patterns), so its js/ts parts resolve to nothing.
 * `oxlint-migration` removes the extensions oxlint owns from ESLint's traversal.
 */
export default defineConfig([
  {
    ignores: ['storybook-static/']
  },
  ...oxlintMigration,
  {
    name: 'app/gjs',
    files: ['**/*.gjs'],
    extends: [ember(import.meta.dirname)]
  },
  {
    name: 'app/gts',
    files: ['**/*.gts'],
    extends: [ember(import.meta.dirname)]
  },
  {
    files: ['**/*.gts'],
    rules: {
      'unicorn/consistent-function-scoping': 'off',
      '@typescript-eslint/no-redundant-type-constituents': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off'
    }
  },
  ...storybook['flat/recommended'],
  ...storybook['flat/csf']
]);
