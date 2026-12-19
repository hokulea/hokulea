import config from '@gossi/config-oxfmt';

// stylelint and the style-dictionary generator own the token CSS,
// oxfmt line-wrapping would collide with them
export default {
  ...config,
  ignorePatterns: [...(config.ignorePatterns ?? []), '**/*.css']
};
