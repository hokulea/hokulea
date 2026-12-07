import Component from '@glimmer/component';
import { hash } from '@ember/helper';
import { on } from '@ember/modifier';

import { element } from 'ember-element-helper';

import { detectSelectMode } from '../../-private/select.ts';

import type { CustomizableSelectPolyfill } from '../../-private/customizable-select-polyfill.ts';
import type { ShapeArgs } from '../../-private/shapes.ts';
import type { TOC } from '@ember/component/template-only';
import type { WithBoundArgs } from '@glint/template';

export type Value = string | number;

export interface OptionSignature {
  Element: HTMLOptionElement | HTMLElement;
  Args: {
    value: Value;
    isSelected: (option: Value) => boolean;
    /** @internal switches to the polyfill option element in fallback mode */
    polyfill?: boolean;
  };
  Blocks: {
    default: [];
  };
}

// `selected` is a boolean content attribute: its presence means selected, and
// the browser's reset algorithm selects the first option when none is. Glimmer
// would route a `selected={{boolean}}` binding through the IDL property and
// write false on every option, wiping the default selection and leaving the
// <selectedcontent> mirror empty. So render the attribute only when the option
// is actually selected and never write it as false.
const Option: TOC<OptionSignature> = <template>
  {{#let (element (if @polyfill "customizable-select-polyfill-option" "option")) as |Tag|}}
    {{#if (@isSelected @value)}}
      <Tag value={{@value}} selected ...attributes>
        {{#if (has-block)}}
          {{yield}}
        {{else}}
          {{@value}}
        {{/if}}
      </Tag>
    {{else}}
      <Tag value={{@value}} ...attributes>
        {{#if (has-block)}}
          {{yield}}
        {{else}}
          {{@value}}
        {{/if}}
      </Tag>
    {{/if}}
  {{/let}}
</template>;

export interface SelectSignature {
  /**
   * The polyfill fallback renders a custom element instead of a select. It
   * mirrors this contract (name, disabled, value, change events), so the
   * public element type stays HTMLSelectElement for form wiring.
   */
  Element: HTMLSelectElement;
  Args: ShapeArgs & {
    /**
     * Multi-select mode: <select multiple size=1> with the customizable
     * dropdown, and the selected values mirrored into the closed control.
     *
     * Removing a value: pointer users can click the × on a selected value.
     * Keyboard follows the native customizable select contract (its select
     * button is inert): untick a selected row in the open panel with
     * Space/Enter, or press Backspace on the closed control to remove the
     * last value.
     */
    multiple?: boolean;
    value?: Value | Value[];
    update?: (value: Value | Value[]) => void;
    disabled?: boolean;
  };
  Blocks: {
    default: [
      {
        Option: WithBoundArgs<typeof Option, 'isSelected' | 'polyfill'>;
      }
    ];
  };
}

export class Select extends Component<SelectSignature> {
  isSelected = (option: Value) => {
    if (Array.isArray(this.args.value)) {
      return this.args.value.includes(option);
    }

    if (this.args.value === undefined) {
      // leave the browser's default first-option selection untouched
      return false;
    }

    return String(option) === String(this.args.value);
  };

  get renderMode() {
    return detectSelectMode(!!this.args.multiple);
  }

  get isNative() {
    return this.renderMode === 'native';
  }

  get isPolyfill() {
    return this.renderMode === 'polyfill';
  }

  get controlTag() {
    return this.isPolyfill ? 'customizable-select-polyfill' : 'select';
  }

  get selectedContentTag() {
    return this.isPolyfill ? 'customizable-select-polyfill-selectedcontent' : 'selectedcontent';
  }

  // the multiple dropdown mode is addressed by size=1 (whatwg/html#12069)
  get dropdownSize() {
    return this.args.multiple && this.isNative ? 1 : undefined;
  }

  // an author button (with <selectedcontent>) is only needed to render custom
  // closed-control content: the chip row for multiple, and any flavor of the
  // polyfill (which has no native default button). A native single select
  // renders the selected option through its own button, which tracks the live
  // selection instead of a one-time clone, so no author button is emitted.
  get rendersButton() {
    return this.isPolyfill || !!this.args.multiple;
  }

  select = (event: Event) => {
    const values = this.isPolyfill
      ? Array.of(...(event.target as CustomizableSelectPolyfill).selectedOptions).map(
          (option) => option.value
        )
      : Array.of(...(event.target as HTMLSelectElement).selectedOptions).map(
          (option) => option.value
        );

    const value = this.args.multiple
      ? (values as Value[])
      : values.length === 1
        ? (values[0] as Value)
        : (values as Value[]);

    this.args.update?.(value);
  };

  get spacing() {
    return this.args.spacing ?? 1;
  }

  <template>
    {{! Canonical customizable select markup (MDN), or its polyfill mirror.
        The select/host element itself is the decorated .select box:
        https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Customizable_select }}
    {{#let (element this.controlTag) as |Control|}}
      {{#let (element this.selectedContentTag) as |SelectedContent|}}
        <Control
          class="select"
          data-spacing={{this.spacing}}
          multiple={{@multiple}}
          size={{this.dropdownSize}}
          disabled={{@disabled}}
          data-test-select
          {{on "input" this.select capture=true}}
          ...attributes
        >
          {{#if this.rendersButton}}
            {{! the button is the select button of the customizable select,
                not nested interactive content }}
            {{! template-lint-disable no-nested-interactive }}
            <button type="button"><SelectedContent /></button>
            {{! template-lint-enable no-nested-interactive }}
          {{/if}}

          {{yield
            (hash Option=(component Option isSelected=this.isSelected polyfill=this.isPolyfill))
          }}
        </Control>
      {{/let}}
    {{/let}}
  </template>
}
