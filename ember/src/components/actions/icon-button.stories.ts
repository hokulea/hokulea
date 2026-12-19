import { hbs } from 'ember-cli-htmlbars';

import { action } from 'storybook/actions';

import { Importance, Intent, Spacing } from '@hokulea/tokens';

import { getIconSvg, listIcons } from '../../-private/stories.ts';

import type { CommandAction } from 'ember-command';

const iconNames = listIcons();

// import type { IconButtonSignature } from './icon-button';
interface IconButtonSignature {
  Element: HTMLButtonElement | HTMLAnchorElement | HTMLSpanElement;
  Args: {
    push?: CommandAction;
    intent?: Intent;
    importance?: Importance;
    spacing?: Spacing;
    disabled?: boolean;
    label: string;
    /** The name of the icon */
    icon: string;
  };
  Blocks: {
    default: [];
  };
}

export default {
  title: 'Components/Actions/IconButton',
  component: 'button',
  parameters: {
    options: {
      showPanel: true,
      showToolbar: true
    }
  },
  argTypes: {
    intent: {
      name: 'Intent',
      options: Object.values(Intent),
      control: {
        type: 'radio',
        labels: {
          [Intent.Action]: 'action (default)',
          [Intent.Danger]: 'danger'
        }
      }
    },
    importance: {
      name: 'Importance',
      options: Object.values(Importance),
      control: {
        type: 'radio',
        labels: {
          [Importance.Supreme]: 'supreme (default)',
          [Importance.Subtle]: 'subtle',
          [Importance.Plain]: 'plain'
        }
      }
    },
    spacing: {
      name: 'Spacing',
      options: Object.values(Spacing),
      control: {
        type: 'radio',
        labels: {
          [Spacing.Zero]: '0 (default)',
          [Spacing.MinusOne]: '-1'
        }
      }
    },
    pressed: {
      name: 'Pressed',
      control: 'boolean'
    },
    label: {
      name: 'Label',
      control: 'text'
    },
    disabled: {
      name: 'Disabled',
      control: 'boolean'
    },
    icon: {
      name: 'Icon',
      options: iconNames.toSorted(),
      control: 'select'
    }
  }
};

/* Use signature args directly, once */
type IconButtonArgs = Partial<IconButtonSignature['Args']>;

function parseDisabledArg(value?: boolean | string): boolean | undefined {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    return JSON.parse(value) as boolean;
  }

  return undefined;
}

const Template = (args: IconButtonArgs) => {
  return {
    template: hbs`
      <IconButton
        @push={{this.push}}
        @intent={{this.intent}}
        @importance={{this.importance}}
        @spacing={{this.spacing}}
        @disabled={{this.disabled}}
        @label={{this.label}}
        @icon={{this.icon}}
      />
    `,
    context: {
      ...args,
      disabled: parseDisabledArg(args.disabled),
      push: action('button pushed'),
      icon: getIconSvg(args.icon as string)
    }
  };
};

export const Showcase = {
  render: Template.bind({}),
  args: {
    label: 'Text',
    icon: 'acorn'
  }
};
