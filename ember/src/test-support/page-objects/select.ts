import { click, select, settled, triggerKeyEvent } from '@ember/test-helpers';
import type { Target } from '@ember/test-helpers';

import { PageObject, selector as sel } from 'fractal-page-object';

import type { ElementLike } from 'fractal-page-object';

const OPTION_SELECTOR = [
  'option:not(selectedcontent option)',
  'customizable-select-polyfill-option:not([data-polyfill-clone])'
].join(', ');

const SELECTED_VALUE_SELECTOR = [
  'selectedcontent > option:checked',
  'customizable-select-polyfill-option[data-polyfill-clone].checked'
].join(', ');

const SELECTED_CONTENT_SELECTOR = [
  'selectedcontent',
  'customizable-select-polyfill-selectedcontent'
].join(', ');

export class SelectPageObject extends PageObject<HTMLSelectElement> {
  static SELECTOR = '[data-test-select]';

  constructor(selector?: string, parent?: PageObject | ElementLike | null, index?: number | null) {
    super(selector ?? SelectPageObject.SELECTOR, parent, index);
  }

  get spacing(): string | null | undefined {
    return this.element?.dataset.spacing;
  }

  get control() {
    return this.element as HTMLSelectElement;
  }

  get opened() {
    const control = this.control;

    return this.usesPolyfill ? control.classList.contains('open') : control.matches(':open');
  }

  /**
   * The options in the open picker, native or polyfill alike.
   */
  $option = sel<HTMLOptionElement | HTMLElement>(OPTION_SELECTOR);

  /**
   * The selected-options mirror inside the closed control's button.
   */
  $selectedContent = sel<HTMLElement>(SELECTED_CONTENT_SELECTOR);

  /**
   * The author button of the closed control (exists in both flavors: native
   * multiple renders it per the customizable select markup).
   */
  $button = sel<HTMLElement>('button');

  /**
   * The rendered selected values in the closed control.
   */
  $selectedValue = sel<HTMLOptionElement | HTMLElement>(SELECTED_VALUE_SELECTOR);

  get usesPolyfill() {
    return this.element?.tagName === 'CUSTOMIZABLE-SELECT-POLYFILL';
  }

  async select(options: string | string[], keepPreviouslySelected?: boolean) {
    await select(this.element as Target, options, keepPreviouslySelected);
  }

  /**
   * Opens the picker. Under the polyfill this is a plain method call; native
   * showPicker() needs user activation, so tests target the fallback mode.
   */
  async open() {
    const host = this.element as unknown as { showPicker?: () => void };

    if (typeof host.showPicker === 'function') {
      host.showPicker.call(this.element);

      return;
    }

    await click(this.element as Target);
  }

  async close() {
    const control = this.control as unknown as { hidePicker: () => void };

    control.hidePicker();

    await settled();
  }

  /**
   * Clicks the picker option with the given value, toggling it in multiple
   * mode.
   */
  async toggle(value: string) {
    const options = [...this.control.querySelectorAll<HTMLElement>(OPTION_SELECTOR)];

    const option =
      options.find((candidate) => candidate.getAttribute('value') === value) ??
      options.find((candidate) => candidate.textContent.trim() === value);

    if (!option) {
      throw new Error(`No picker option found for value: ${value}`);
    }

    await click(option);
  }

  /**
   * Toggles a picker option with keyboard only: focus it and press Enter.
   */
  async toggleWithKeyboard(value: string) {
    const options = [...this.control.querySelectorAll<HTMLElement>(OPTION_SELECTOR)];

    const option = options.find((candidate) => candidate.getAttribute('value') === value);

    if (!option) {
      throw new Error(`No picker option found for value: ${value}`);
    }

    option.focus();

    await triggerKeyEvent(option, 'keydown', 'Enter');
  }

  /**
   * Clicks the × of the selected value with the given value. The × is a
   * pointer-only span (see the component docs for the keyboard paths); in the
   * native customizable flavor removal happens by un-ticking the option in
   * the picker.
   */
  async removeSelectedValue(value: string) {
    const selectedValues = [...this.control.querySelectorAll<HTMLElement>(SELECTED_VALUE_SELECTOR)];

    const selectedValue = selectedValues.find(
      (candidate) => candidate.getAttribute('value') === value
    );

    if (!selectedValue) {
      throw new Error(`No selected value rendered for: ${value}`);
    }

    const remove = selectedValue.querySelector('.select-selected-value-remove');

    if (!remove) {
      throw new Error(`Selected value has no remove affordance: ${value}`);
    }

    await click(remove);
  }
}
