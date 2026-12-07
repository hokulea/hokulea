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

const Option: TOC<OptionSignature> = <template>
  {{#let (element (if @polyfill "customizable-select-polyfill-option" "option")) as |Tag|}}
    <Tag value={{@value}} selected={{(@isSelected @value)}} ...attributes>
      {{#if (has-block)}}
        {{yield}}
      {{else}}
        {{@value}}
      {{/if}}
    </Tag>
  {{/let}}
</template>;

export interface SelectSignature {
  Element: HTMLSelectElement;
  Args: ShapeArgs & {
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

  get usesNative() {
    return this.renderMode === 'native';
  }

  get usesPolyfill() {
    return this.renderMode === 'polyfill';
  }

  // the multiple dropdown mode is addressed by size=1 (whatwg/html#12069)
  get dropdownSize() {
    return this.args.multiple && this.usesNative ? 1 : undefined;
  }

  get rendersButton() {
    return this.usesPolyfill || !!this.args.multiple;
  }

  select = (event: Event) => {
    const values = this.usesPolyfill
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
    {{#let
      (element (if this.usesPolyfill "customizable-select-polyfill" "select"))
      (element
        (if this.usesPolyfill "customizable-select-polyfill-selectedcontent" "selectedcontent")
      )
      as |Control SelectedContent|
    }}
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
          {{! the button is the select button of the customizable select, not nested interactive content }}
          {{! template-lint-disable-next-line no-nested-interactive }}
          <button type="button"><SelectedContent /></button>
        {{/if}}

        {{yield
          (hash Option=(component Option isSelected=this.isSelected polyfill=this.usesPolyfill))
        }}
      </Control>
    {{/let}}
  </template>
}
