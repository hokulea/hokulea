import { click, select, triggerKeyEvent } from '@ember/test-helpers';

import { PageObject, selector as sel } from 'fractal-page-object';

import type { Target } from '@ember/test-helpers';
import type { ElementLike } from 'fractal-page-object';

const ROW_SELECTOR = [
  'option:not(selectedcontent option)',
  'customizable-select-polyfill-option:not([data-polyfill-clone])'
].join(', ');

const SELECTED_VALUE_SELECTOR = [
  'selectedcontent > option:checked',
  'customizable-select-polyfill-option[data-polyfill-clone].checked'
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

  $option = sel<HTMLOptionElement>('option');

  /**
   * Option rows in the open picker, in both the native customizable mode and
   * the polyfill fallback mode.
   */
  $row = sel<HTMLOptionElement | HTMLElement>(ROW_SELECTOR);

  /**
   * The rendered selected values in the closed control.
   */
  $selectedValue = sel<HTMLOptionElement | HTMLElement>(SELECTED_VALUE_SELECTOR);

  get isPolyfilled() {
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

  /**
   * Clicks the picker row with the given value, toggling it in multiple mode.
   */
  async toggle(value: string) {
    const control = this.element;

    if (!control) {
      throw new Error('Select control is not rendered');
    }

    const rows = [...control.querySelectorAll<HTMLElement>(ROW_SELECTOR)];

    const row =
      rows.find((candidate) => candidate.getAttribute('value') === value) ??
      rows.find((candidate) => candidate.textContent.trim() === value);

    if (!row) {
      throw new Error(`No select option row found for value: ${value}`);
    }

    await click(row);
  }

  /**
   * Toggles a picker row with keyboard only: focus it and press Enter.
   */
  async toggleWithKeyboard(value: string) {
    const control = this.element;

    if (!control) {
      throw new Error('Select control is not rendered');
    }

    const rows = [...control.querySelectorAll<HTMLElement>(ROW_SELECTOR)];

    const row = rows.find((candidate) => candidate.getAttribute('value') === value);

    if (!row) {
      throw new Error(`No select option row found for value: ${value}`);
    }

    row.focus();

    await triggerKeyEvent(row, 'keydown', 'Enter');
  }

  /**
   * Clicks the × of the selected value with the given value. The × is a
   * pointer-only span (see the component docs for the keyboard paths); in the
   * native customizable flavor removal happens by un-ticking the row in the
   * picker.
   */
  async removeSelectedValue(value: string) {
    const control = this.element;

    if (!control) {
      throw new Error('Select control is not rendered');
    }

    const selectedValues = [...control.querySelectorAll<HTMLElement>(SELECTED_VALUE_SELECTOR)];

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
