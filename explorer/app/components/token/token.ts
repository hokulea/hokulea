import { tokens } from '@hokulea/tokens';
import type { Token } from '@hokulea/tokens';

export function findToken(name: string): Token | undefined {
  const lookup = name.replace('--', '');

  // indexing a Record<string, Token> is always typed Token, but the key can
  // genuinely be absent at runtime
  if (lookup in tokens) {
    return tokens[lookup];
  }

  return undefined;
}

export function findDescription(name: string): string | undefined {
  const token = findToken(name);

  if (token) {
    return token.description;
  }

  return undefined;
}

export function findValue(name: string): unknown {
  const token = findToken(name);

  if (token) {
    return token.value;
  }

  return undefined;
}
