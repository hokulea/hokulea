import type { ShapeArgs } from '../../-private/shapes.ts';

export type InputArgs<T> = ShapeArgs & {
  value?: T;
  update?: (value: T) => void;
  disabled?: boolean;
};

export const pickAsNumber = (update?: (value: number) => void) => (value: string) => {
  // parseFloat is intentional over Number(): partial or decorated input
  // ("" or "1,234") must not coerce to 0
  // oxlint-disable-next-line unicorn/prefer-number-coercion
  const numeric = Number.parseFloat(value);

  if (update) {
    update(numeric);
  }
};
