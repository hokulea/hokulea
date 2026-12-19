import node from '@gossi/config-oxlint/node';

// this package's tsconfig.json is the published shared config, so the oxlint
// config file must stay out of its program; tsgolint then sees `import.meta.dirname`
// as an error type without node types
// oxlint-disable-next-line typescript/no-unsafe-argument
export default node(import.meta.dirname);
