import { action } from 'storybook/actions';

import {
  DISABLED_ARG_TYPE,
  parseOptionalBooleanArg,
  PLACEHOLDER_ARG_TYPE,
  SPACING_ARG_TYPE
} from '#storybook';

import { DateInput, type DateInputSignature } from './date-input.gts';

import type { Meta, StoryObj } from 'ember-storybook';

export default {
  title: 'Controls/DateInput',
  component: DateInput,
  argTypes: {
    ...DISABLED_ARG_TYPE,
    ...PLACEHOLDER_ARG_TYPE,
    ...SPACING_ARG_TYPE,
    value: {
      control: 'date'
    }
  }
} satisfies Meta;

type Args = DateInputSignature['Args'] & { disabled: boolean | string; value: string | Date };

function parseArgs(args: Args): Args {
  let value: string;

  if (args.value) {
    const date = new Date(args.value);
    const isoString = date.toISOString();

    value = isoString.slice(0, Math.max(0, isoString.indexOf('T')));
  }

  return {
    ...args,

    disabled: parseOptionalBooleanArg(args.disabled),
    // @ts-expect-error something huh?
    value
  };
}

export const Showcase: StoryObj<Args> = {
  args: {
    update: action('update')
  },

  decorators: [(story, { args }) => story({ args: parseArgs(args) })]
};
