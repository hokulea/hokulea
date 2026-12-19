import node from '@gossi/config-oxlint/node';

// the config file is outside the tsconfig program, so tsgolint checks it
// without node types and `import.meta.dirname` reads as an error type
// oxlint-disable-next-line typescript/no-unsafe-argument
const config = node(import.meta.dirname);

export default {
  ...config,
  overrides: [
    ...(config.overrides ?? []),
    {
      // oxlint's no-redeclare does not know the TypeScript value+type merge
      // (`export const X` + `export type X`), tsc catches real redeclarations
      files: ['**/*.ts'],
      rules: { 'no-redeclare': 'off' }
    }
  ]
};
