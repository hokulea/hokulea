import { action } from 'storybook/actions';

import { DISABLED_ARG_TYPE, parseOptionalBooleanArg } from '#storybook';

import { Checkbox, type CheckboxSignature } from './checkbox.gts';

import type { Meta, StoryObj } from 'ember-storybook';

export default {
  title: 'Controls/Checkbox',
  component: Checkbox,
  argTypes: {
    ...DISABLED_ARG_TYPE,
    value: {
      control: 'boolean'
    }
  }
} satisfies Meta;

type Args = CheckboxSignature['Args'] & { disabled: boolean | string; value: boolean | string };

function parseArgs(args: Args): Args {
  return {
    ...args,

    disabled: parseOptionalBooleanArg(args.disabled),

    value: parseOptionalBooleanArg(args.value)
  };
}

export const Showcase: StoryObj<Args> = {
  args: {
    update: action('update')
  },

  decorators: [(story, { args }) => story({ args: parseArgs(args) })]
};
