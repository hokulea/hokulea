export function parseOptionalBooleanArg(arg?: boolean | string): boolean {
  if (typeof arg === 'boolean') {
    return arg;
  }

  if (typeof arg === 'string') {
    return JSON.parse(arg) as boolean;
  }

  return false;
}
