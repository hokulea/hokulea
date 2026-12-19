import node from '@gossi/config-oxlint/node';

const config = node(import.meta.dirname);

export default {
  ...config,
  overrides: [
    ...(config.overrides ?? []),
    // the node config sets env `node` globally; the app directories are browser land
    {
      files: ['{src,app,tests}/**'],
      env: { browser: true }
    },
    {
      // storybook config and webpack loaders run as CommonJS inside the
      // storybook toolchain, so module conversion rules do not apply there
      files: ['.storybook/**'],
      rules: {
        'unicorn/prefer-module': 'off'
      }
    }
  ]
};
