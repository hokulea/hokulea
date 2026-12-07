/**
 * Fork of https://github.com/josepharhar/customizable-select-polyfill,
 * commit d2c204b9bf2bbcc181621ceb39548081eb293efa (fetched Dec 05 2026).
 * Upstream is a demo polyfill for the customizable select feature
 * (appearance: base-select). It is vendored here with attribution, converted
 * to TypeScript, and patched so the fallback markup behaves like the multiple
 * dropdown mode defined in https://github.com/whatwg/html/pull/12069 and
 * https://github.com/whatwg/html/pull/12430.
 *
 * All patches are marked with "hokulea patch" and are gated on the
 * "multiple" attribute, so single-select behavior stays upstream.
 */

// Marks option clones that mirror the source options inside a selectedcontent
// element. Mirrors the spec behavior where such clones are not associated
// with the select element (whatwg/html#12430).
const CLONE_ATTRIBUTE = 'data-polyfill-clone';

const SELECT_TAG = 'CUSTOMIZABLE-SELECT-POLYFILL';
const OPTION_TAG = 'CUSTOMIZABLE-SELECT-POLYFILL-OPTION';

// Type guards instead of instanceof on the classes below: the two element
// classes reference each other, and tag checks keep that cycle out of the
// runtime references.
function isSelectNode(node: unknown): node is CustomizableSelectPolyfill {
  return node instanceof HTMLElement && node.tagName === SELECT_TAG;
}

function isOptionNode(node: unknown): node is CustomizableSelectPolyfillOption {
  return node instanceof HTMLElement && node.tagName === OPTION_TAG;
}

function firstAncestorSelect(node: Node): CustomizableSelectPolyfill | undefined {
  for (let parent = node.parentNode; parent; parent = parent.parentNode) {
    if (isSelectNode(parent)) {
      return parent;
    }
  }

  return undefined;
}

class CustomizableSelectPolyfillOption extends HTMLElement {
  static observedAttributes = ['selected', 'disabled'];

  select: CustomizableSelectPolyfill | undefined;

  clickEventListenerInstance: () => void;

  constructor() {
    super();

    const root = this.attachShadow({ mode: 'open' });
    const slot = document.createElement('slot');

    root.append(slot);

    const style = document.createElement('style');

    // hokulea patch: upstream renders the checkmark inside this shadow tree,
    // where the core stylesheet cannot reach it. The checkmark moved to the
    // light-side ::before pseudo-element in @hokulea/core select.css, so it
    // can use the same icon treatment as the native ::checkmark.
    style.textContent = `
      :host {
        min-inline-size: 24px;
        min-block-size: max(24px, 1lh);
        padding-inline: 0.5em;
        display: flex;
        align-items: center;
        gap: 0.5em;
      }

      :host(:hover) {
        background-color: color-mix(in lab, currentColor 10%, transparent);
      }
      :host(:active) {
        background-color: color-mix(in lab, currentColor 20%, transparent);
      }
      :host([disabled]) {
        color: color-mix(in srgb, currentColor 50%, transparent);
      }
    `;
    root.append(style);

    this.clickEventListenerInstance = this.clickEventListener.bind(this);
  }

  get value(): string {
    return this.getAttribute('value') ?? this.textContent.trim();
  }

  // hokulea patch: setter so property assignment (Glimmer) mirrors the value
  // attribute, like HTMLOptionElement.
  set value(value: string) {
    this.setAttribute('value', value);
  }

  get selected(): boolean {
    return this.hasAttribute('selected');
  }

  set selected(selected: boolean) {
    if (selected) {
      this.setAttribute('selected', '');
    } else {
      this.removeAttribute('selected');
    }
  }

  get isClone(): boolean {
    return this.hasAttribute(CLONE_ATTRIBUTE);
  }

  connectedCallback() {
    // hokulea patch: clones are inert display artifacts.
    if (this.isClone) {
      return;
    }

    this.setAttribute('tabindex', '0');
    this.setAttribute('role', 'option'); // hokulea patch
    this.setAttribute('aria-selected', 'false'); // hokulea patch

    this.select = firstAncestorSelect(this);

    if (this.select) {
      this.select.optionAdded(this);
    }

    this.addEventListener('click', this.clickEventListenerInstance);
  }

  disconnectedCallback() {
    if (this.isClone) {
      return;
    }

    if (this.select) {
      this.select.optionRemoved(this);
      this.select = undefined;
    }

    this.setChecked(false);
    this.removeEventListener('click', this.clickEventListenerInstance);
  }

  // hokulea patch: the component drives selectedness through the selected
  // attribute, which must stay in sync with the element state. Attribute
  // changes are silent, like native programmatic selection.
  attributeChangedCallback(name: string) {
    if (name === 'selected') {
      this.select?.setOptionSelectedness(this, this.hasAttribute('selected'), false);
    }
  }

  clickEventListener() {
    if (this.isClone || this.hasAttribute('disabled')) {
      return;
    }

    if (!this.select) {
      return;
    }

    this.select.activateOption(this);
  }

  activate() {
    // hokulea patch: shared by click and keyboard activation.
    this.clickEventListener();
  }

  setChecked(checked: boolean) {
    this.classList.toggle('checked', checked);

    if (!this.isClone) {
      this.setAttribute('aria-selected', checked ? 'true' : 'false');
    }
  }
}

class CustomizableSelectPolyfill extends HTMLElement {
  // hokulea patch: form association, so a multiple select in fallback mode
  // submits the same entries a real <select multiple name=...> would.
  static formAssociated = true;

  buttonSlot: HTMLSlotElement;
  innerElement: HTMLDivElement;
  picker: HTMLDivElement;
  optionSlot: HTMLSlotElement;
  internals: ElementInternals;

  mutationObserver: MutationObserver;

  // this.options contains all descendant option elements and is updated when
  // option elements are inserted to the document.
  options: Set<CustomizableSelectPolyfillOption>;

  // hokulea patch: checked options for multiple mode, membership only.
  // Iteration uses this.options, which keeps DOM order: the spec clones
  // options into selectedcontent in option order.
  checkedOptions: Set<CustomizableSelectPolyfillOption>;

  selectedOption: CustomizableSelectPolyfillOption | undefined;

  descendantSelectedcontents: Set<CustomizableSelectPolyfillSelectedContent>;

  clickEventListenerInstance: (event: MouseEvent) => void;
  toggleEventListenerInstance: (event: Event) => void;

  // hokulea patch: focus restoration when the panel closes
  beforeToggleEventListenerInstance: (event: Event) => void;
  hadFocusInside = false;

  // hokulea patch: keyboard support, upstream only made options focusable.
  keydownEventListenerInstance: (event: KeyboardEvent) => void;

  constructor() {
    super();

    const root = this.attachShadow({ mode: 'open', slotAssignment: 'manual' });

    this.buttonSlot = document.createElement('slot');
    this.buttonSlot.id = 'select-button';
    root.append(this.buttonSlot);

    this.innerElement = document.createElement('div');
    this.innerElement.id = 'inner-element';
    this.buttonSlot.append(this.innerElement);

    this.picker = document.createElement('div');
    this.picker.setAttribute('popover', 'auto');
    this.picker.setAttribute('role', 'listbox'); // hokulea patch
    this.picker.id = 'picker';
    this.picker.part = 'picker';
    root.append(this.picker);

    this.optionSlot = document.createElement('slot');
    this.optionSlot.id = 'select-popover-options';
    this.picker.append(this.optionSlot);

    this.mutationObserver = new MutationObserver(this.mutationObserverCallback.bind(this));

    this.options = new Set();
    this.checkedOptions = new Set();
    this.descendantSelectedcontents = new Set();

    this.internals = this.attachInternals();

    const style = document.createElement('style');

    style.textContent = `
    :host {
      text-transform: initial;
      text-align: initial;
      text-indent: initial;
      border: 1px solid currentColor;
      padding-block: 0.25em;
      padding-inline: 0.5em;
      min-inline-size: calc-size(auto, max(size, 24px));
      min-block-size: calc-size(auto, max(size, 24px, 1lh));
      display: inline-flex;
      gap: 0.5em;
      border-radius: 0.5em;
      user-select: none;
      -webkit-user-select: none;
      box-sizing: border-box;

      anchor-name: --select;
    }

    :host(:hover) {
      background-color: color-mix(in lab, currentColor 10%, transparent);
    }
    :host(:active) {
      background-color: color-mix(in lab, currentColor 20%, transparent);
    }
    :host([disabled]) {
      color: color-mix(in srgb, currentColor 50%, transparent);
    }

    :host::after {
      content: counter(fake-counter-name, disclosure-open);
      display: block;
      margin-inline-start: auto;
    }

    [popover] {
      box-sizing: border-box;
      border: 1px solid;
      padding: 0;
      color: CanvasText;
      background-color: Canvas;
      margin: 0;
      inset: auto;
      min-inline-size: anchor-size(self-inline);
      min-block-size: 1lh;
      max-block-size: -webkit-fill-available;
      max-block-size: stretch;
      overflow: auto;
      position-area: block-end span-inline-end;
      position-try-order: most-block-size;
      position-try-fallbacks:
        block-start span-inline-end,
        block-end span-inline-start,
        block-start span-inline-end;

      position-anchor: --select;
    }
    `;
    root.append(style);

    this.clickEventListenerInstance = this.clickEventListener.bind(this);
    this.toggleEventListenerInstance = this.toggleEventListener.bind(this);
    this.beforeToggleEventListenerInstance = this.beforeToggleEventListener.bind(this);
    this.keydownEventListenerInstance = this.keydownEventListener.bind(this);
  }

  get multiple(): boolean {
    return this.hasAttribute('multiple');
  }

  // hokulea patch: setter so property assignment (Glimmer) mirrors the
  // multiple attribute, like HTMLSelectElement.
  set multiple(multiple: boolean) {
    if (multiple) {
      this.setAttribute('multiple', '');
    } else {
      this.removeAttribute('multiple');
    }
  }

  get name(): string {
    return this.getAttribute('name') ?? '';
  }

  set name(name: string) {
    this.setAttribute('name', name);
  }

  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }

  // hokulea patch: setter so property assignment (Glimmer, form code) mirrors
  // the disabled attribute, like HTMLButtonElement.
  set disabled(disabled: boolean) {
    if (disabled) {
      this.setAttribute('disabled', '');
    } else {
      this.removeAttribute('disabled');
    }
  }

  // hokulea patch: reflect the interfaces the <select> element has, as far as
  // this component needs them.
  get value(): string | string[] {
    if (this.multiple) {
      return this.selectedOptionElements.map((option) => option.value);
    }

    return this.selectedOption?.value ?? '';
  }

  get selectedOptions(): CustomizableSelectPolyfillOption[] {
    return this.selectedOptionElements;
  }

  get selectedOptionElements(): CustomizableSelectPolyfillOption[] {
    return [...this.options].filter((option) => this.isChecked(option));
  }

  isChecked(option: CustomizableSelectPolyfillOption): boolean {
    return this.multiple ? this.checkedOptions.has(option) : this.selectedOption === option;
  }

  connectedCallback() {
    this.mutationObserver.observe(this, {
      attributes: false,
      childList: true,
      subtree: true
    });
    this.manuallyAssignSlots();
    this.setAttribute('tabindex', '0');
    this.setAttribute('role', 'combobox'); // hokulea patch
    this.setAttribute('aria-haspopup', 'listbox'); // hokulea patch
    this.setAttribute('aria-expanded', 'false'); // hokulea patch

    if (this.multiple) {
      // hokulea patch
      this.setAttribute('aria-multiselectable', 'true');
    }

    this.addEventListener('click', this.clickEventListenerInstance);
    this.addEventListener('keydown', this.keydownEventListenerInstance);
    this.picker.addEventListener('beforetoggle', this.beforeToggleEventListenerInstance);
    this.picker.addEventListener('toggle', this.toggleEventListenerInstance);

    // hokulea patch: options connect before the host inside the initial
    // insertion, but sync once more here so form value order is stable.
    this.syncFormValue();
  }

  disconnectedCallback() {
    this.mutationObserver.disconnect();
    this.removeEventListener('click', this.clickEventListenerInstance);
    this.removeEventListener('keydown', this.keydownEventListenerInstance);
    this.picker.removeEventListener('beforetoggle', this.beforeToggleEventListenerInstance);
    this.picker.removeEventListener('toggle', this.toggleEventListenerInstance);
  }

  clickEventListener(event: MouseEvent) {
    // hokulea patch: a disabled select never opens its picker.
    if (this.disabled) {
      return;
    }

    if (this.isPathInPicker(event)) {
      return;
    }

    // hokulea patch: invoking the trigger toggles the panel. A press on the
    // trigger while open also light-dismisses the popover; hiding an
    // already-closed panel and re-removing the class is idempotent, which
    // keeps this correct with and without the dismiss having fired.
    if (this.classList.contains('open')) {
      this.hidePicker();

      return;
    }

    this.showPicker();
  }

  isPathInPicker(event: Event): boolean {
    for (const node of event.composedPath()) {
      if (node === this.picker) {
        return true;
      } else if (node === this) {
        return false;
      }
    }

    return false;
  }

  // hokulea patch: capture whether focus sits inside the control while the
  // panel content is still visible; once hidden, the option that had focus
  // lands in a display:none subtree and the browser drops focus to the body.
  beforeToggleEventListener(event: Event) {
    const toggle = event as ToggleEvent;

    if (toggle.newState === 'closed') {
      this.hadFocusInside = this.contains(document.activeElement);
    }
  }

  toggleEventListener(event: Event) {
    const toggle = event as ToggleEvent;
    const open = toggle.newState === 'open';

    // hokulea patch: setOpenState centralizes class and aria-expanded.
    this.setOpenState(open);

    // hokulea patch: like the native select, closing the panel returns focus
    // to the trigger when the panel had owned it. hadFocusInside was captured
    // at beforetoggle while focus was still visible, so dismissals into an
    // outside element never set it and never steal their focus back. Chrome
    // blurs the hidden option only after the toggle event, so focus() here
    // wins: the delayed blur targets the option, not the re-focused host.
    if (!open && this.hadFocusInside) {
      this.hadFocusInside = false;
      this.focus();
    }
  }

  // hokulea patch: arrow keys move between options, Enter and Space activate
  // the focused option. Esc and light dismiss come from the popover.
  keydownEventListener(event: KeyboardEvent) {
    if (this.disabled) {
      return;
    }

    const open = this.picker.matches(':popover-open');
    const visible = this.selectableOptionElements();

    if (visible.length === 0) {
      return;
    }

    const focused = document.activeElement;
    const focusIndex = isOptionNode(focused) ? visible.indexOf(focused) : -1;

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();

        if (!open) {
          this.showPicker();
        }

        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const next =
          focusIndex === -1 ? (delta === 1 ? 0 : visible.length - 1) : focusIndex + delta;

        visible[Math.min(Math.max(next, 0), visible.length - 1)]?.focus();

        break;
      }
      case 'Home':
      case 'End': {
        if (open) {
          event.preventDefault();
          (event.key === 'Home' ? visible[0] : visible.at(-1))?.focus();
        }

        break;
      }
      case 'Enter':
      case ' ': {
        event.preventDefault();

        if (!open) {
          this.showPicker();

          const target = this.selectedOptionElements[0] ?? visible[0];

          target?.focus();
        } else if (isOptionNode(focused)) {
          focused.activate();
        } else {
          // hokulea patch: invoking the trigger on the keyboard toggles
          this.hidePicker();
        }

        break;
      }
      case 'Backspace': {
        // hokulea patch: select2 behavior, Backspace removes the last
        // selected value
        if (!this.multiple || open) {
          break;
        }

        event.preventDefault();

        const last = this.selectedOptionElements.at(-1);

        if (last) {
          this.setOptionSelectedness(last, false, true);
        }

        break;
      }
      // No default
    }
  }

  selectableOptionElements(): CustomizableSelectPolyfillOption[] {
    return [...this.options].filter((option) => !option.hasAttribute('disabled'));
  }

  mutationObserverCallback(mutationList: MutationRecord[]) {
    let needsSlotAssignment = false;
    let selectedOptionChanged = false;

    for (const mutation of mutationList) {
      if (mutation.type === 'childList' && mutation.target === this) {
        needsSlotAssignment = true;
      }

      for (
        let ancestor: Node | undefined = mutation.target;
        ancestor && !isSelectNode(ancestor);
        ancestor = ancestor.parentNode ?? undefined
      ) {
        if (ancestor === this.selectedOption || (this.multiple && isOptionNode(ancestor))) {
          selectedOptionChanged = true;
        }
      }
    }

    if (needsSlotAssignment) {
      this.manuallyAssignSlots();
    }

    if (selectedOptionChanged) {
      this.innerElement.textContent = this.multiple
        ? this.selectedOptionElements.map((option) => option.textContent).join(', ')
        : (this.selectedOption?.textContent ?? '');

      // The real implementation doesn't do this, but it also clones when
      // parsing </option> end tags which we can't do from userland, so this
      // will work.
      this.cloneSelectedcontent();
    }
  }

  manuallyAssignSlots() {
    let firstButton: HTMLButtonElement | undefined;
    const otherChildren: Node[] = [];

    for (const child of this.childNodes) {
      if (!firstButton && child instanceof HTMLButtonElement) {
        firstButton = child;
      } else {
        otherChildren.push(child);
      }
    }

    if (firstButton) {
      if (this.multiple) {
        // hokulea patch: selected values in multiple mode carry the remove
        // affordance, so the button cannot be inert; -1 keeps it out of the
        // tab order instead.
        firstButton.setAttribute('tabindex', '-1');
      } else {
        firstButton.setAttribute('inert', '');
      }

      this.buttonSlot.assign(firstButton);
    } else {
      this.buttonSlot.assign();
    }

    this.optionSlot.assign(...(otherChildren as (Element | Text)[]));
  }

  selectedcontentAdded(selectedcontent: CustomizableSelectPolyfillSelectedContent) {
    this.descendantSelectedcontents.add(selectedcontent);
    this.cloneSelectedcontent();
  }

  selectedcontentRemoved(selectedcontent: CustomizableSelectPolyfillSelectedContent) {
    this.descendantSelectedcontents.delete(selectedcontent);
  }

  cloneSelectedcontent() {
    // hokulea patch: multiple mirrors whatwg/html#12430, the select clones
    // every option, in option order, and only the selected clones are
    // displayed. Single keeps the upstream behavior of cloning the selected
    // option's content.
    const sources = [...this.options];

    for (const selectedcontent of this.descendantSelectedcontents) {
      while (selectedcontent.firstChild) {
        selectedcontent.firstChild.remove();
      }

      if (this.multiple) {
        for (const [index, option] of sources.entries()) {
          const clone = option.cloneNode(false) as CustomizableSelectPolyfillOption;

          clone.setAttribute(CLONE_ATTRIBUTE, '');
          clone.removeAttribute('tabindex');

          for (const child of option.childNodes) {
            clone.append(child.cloneNode(true));
          }

          if (this.checkedOptions.has(option)) {
            clone.classList.add('checked');
            clone.setAttribute('aria-selected', 'true');
            clone.append(this.createSelectedValueRemove(option));
          }

          clone.dataset.polyfillIndex = String(index);
          selectedcontent.append(clone);
        }

        continue;
      }

      if (this.selectedOption) {
        for (const child of this.selectedOption.childNodes) {
          selectedcontent.append(child.cloneNode(true));
        }
      }
    }
  }

  // hokulea patch: the × on a selected value in multiple mode is a pointer
  // shortcut only. A native customizable select makes the select button and
  // its contents inert (HTML spec), so a keyboard-operable remove control
  // cannot exist there; the polyfill matches that contract: keyboard removal
  // unticks the row in the panel (Space/Enter) or Backspace drops the last
  // value on the closed control. A span stays out of the tab order and the
  // a11y tree; clones are rebuilt on every change, so the listener dies with
  // the clone.
  createSelectedValueRemove(option: CustomizableSelectPolyfillOption): HTMLSpanElement {
    const remove = document.createElement('span');

    remove.className = 'select-selected-value-remove';
    remove.setAttribute('aria-hidden', 'true');

    remove.addEventListener('click', (event) => {
      // keep the host click listener from opening the picker
      event.stopPropagation();
      this.setOptionSelectedness(option, false, true);
    });

    return remove;
  }

  optionAdded(option: CustomizableSelectPolyfillOption) {
    // hokulea patch: clones are display artifacts, not selectable options.
    if (option.hasAttribute(CLONE_ATTRIBUTE)) {
      return;
    }

    this.options.add(option);

    if (this.multiple) {
      // hokulea patch: multiple never auto-selects the first option, it only
      // honors the selected attribute, like <select multiple>.
      if (option.hasAttribute('selected') && !this.checkedOptions.has(option)) {
        this.checkedOptions.add(option);
        option.setChecked(true);
      }

      this.cloneSelectedcontent();
      this.syncFormValue();

      return;
    }

    if (!this.selectedOption || option.hasAttribute('selected')) {
      this.selectOption(option);
    }
  }

  optionRemoved(option: CustomizableSelectPolyfillOption) {
    this.options.delete(option);
    this.checkedOptions.delete(option);

    if (option === this.selectedOption) {
      this.selectOption();
    }

    // hokulea patch: keep clones and submitted values in sync with the list
    this.innerElement.textContent = this.multiple
      ? this.selectedOptionElements.map((other) => other.textContent).join(', ')
      : (this.selectedOption?.textContent ?? '');
    this.cloneSelectedcontent();
    this.syncFormValue();
  }

  // hokulea patch: single entry point for selection changes. fromUser marks
  // user interaction (click, Enter, Space) versus state driven by the
  // selected attribute. Events are only fired for user interaction, matching
  // native behavior where programmatic selectedness changes are silent.
  setOptionSelectedness(
    option: CustomizableSelectPolyfillOption,
    selected: boolean,
    fromUser: boolean
  ) {
    if (!this.multiple) {
      if (selected) {
        this.selectOption(option, fromUser);
      }

      return;
    }

    if (this.disabled || option.hasAttribute('disabled')) {
      return;
    }

    const isSelected = this.checkedOptions.has(option);

    if (isSelected === selected) {
      return;
    }

    if (selected) {
      this.checkedOptions.add(option);
    } else {
      this.checkedOptions.delete(option);
    }

    option.setChecked(selected);

    this.refreshSelection(fromUser);
  }

  // hokulea patch: click and keyboard activation route through here. In
  // multiple mode the picker stays open while toggling, matching
  // whatwg/html#12069.
  activateOption(option: CustomizableSelectPolyfillOption) {
    if (this.multiple) {
      this.setOptionSelectedness(option, !this.isChecked(option), true);

      return;
    }

    this.selectOption(option, true);
    this.hidePicker();
  }

  refreshSelection(fromUser: boolean) {
    this.innerElement.textContent = this.selectedOptionElements
      .map((option) => option.textContent)
      .join(', ');
    this.cloneSelectedcontent();
    this.syncFormValue();

    if (fromUser) {
      this.dispatchEvent(new Event('input', { bubbles: true }));
      this.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  // hokulea patch: single entry point for exclusive selection. Events fire
  // only for user interaction, like a real select: attaching options or
  // driving selectedness through the selected attribute stays silent.
  selectOption(option?: CustomizableSelectPolyfillOption, fromUser = false) {
    // hokulea patch: fix upstream Set misuse (options.size() / options[0]).
    if (!option && this.options.size > 0) {
      option = this.options.values().next().value;
    }

    if (this.selectedOption === option) {
      return;
    }

    if (this.selectedOption) {
      this.selectedOption.setChecked(false);
    }

    if (option) {
      option.setChecked(true);
    }

    this.selectedOption = option;
    this.innerElement.textContent = option ? option.textContent : '';

    this.cloneSelectedcontent();
    this.syncFormValue();

    if (fromUser) {
      this.dispatchEvent(new Event('input', { bubbles: true }));
      this.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  // hokulea patch: keep FormData entries in DOM order, like a real
  // <select multiple name=...> would submit.
  syncFormValue() {
    if (this.multiple) {
      const data = new FormData();
      const name = this.name;

      if (name) {
        for (const option of this.selectedOptionElements) {
          data.append(name, option.value);
        }
      }

      this.internals.setFormValue(data);
    } else if (this.name && this.selectedOption) {
      this.internals.setFormValue(this.selectedOption.value);
    } else {
      // the DOM API models "no value" as null
      // eslint-disable-next-line unicorn/no-null
      this.internals.setFormValue(null);
    }
  }

  formResetCallback() {
    // hokulea patch: restore selectedness from the selected attributes.
    if (this.multiple) {
      for (const option of this.checkedOptions) {
        option.setChecked(false);
      }

      this.checkedOptions.clear();

      for (const option of this.options) {
        if (option.hasAttribute('selected')) {
          this.checkedOptions.add(option);
          option.setChecked(true);
        }
      }

      this.cloneSelectedcontent();
      this.syncFormValue();
    } else {
      const selected = [...this.options].find((option) => option.hasAttribute('selected'));

      this.selectOption(selected);
    }
  }

  showPicker() {
    if (this.disabled) {
      return;
    }

    this.picker.showPopover();
    // hokulea patch: the popover toggle event is queued as a task, so apply
    // the open state synchronously here as well. The toggle listener still
    // covers state changes that bypass these methods (Esc, light dismiss).
    this.setOpenState(true);
  }

  hidePicker() {
    this.picker.hidePopover();
    this.setOpenState(false);
  }

  setOpenState(open: boolean) {
    this.classList.toggle('open', open);
    this.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
}

// hokulea patch: intentionally not implementing the label attribute,
// following upstream: https://github.com/openui/open-ui/issues/1115
class CustomizableSelectPolyfillOptgroup extends HTMLElement {
  constructor() {
    super();

    const root = this.attachShadow({ mode: 'open' });
    const slot = document.createElement('slot');

    root.append(slot);

    const style = document.createElement('style');

    style.textContent = `
      :host {
        font-weight: bolder;
      }

      :host option {
        font-weight: normal;
      }

      :host legend {
        padding-inline: 0.5em;
        min-block-size: 1lh;
      }
    `;
    root.append(style);
  }
}

class CustomizableSelectPolyfillSelectedContent extends HTMLElement {
  select: CustomizableSelectPolyfill | undefined;

  connectedCallback() {
    this.select = firstAncestorSelect(this);
    this.select?.selectedcontentAdded(this);
  }

  disconnectedCallback() {
    this.select?.selectedcontentRemoved(this);
    this.select = undefined;
  }
}

// hokulea patch: registration moved into an explicit call so the custom
// elements are only defined when the fallback is actually used.
let defined = false;

export function defineCustomizableSelectPolyfill() {
  if (defined || typeof customElements === 'undefined') {
    return;
  }

  defined = true;

  if (!customElements.get('customizable-select-polyfill')) {
    customElements.define('customizable-select-polyfill', CustomizableSelectPolyfill);
  }

  if (!customElements.get('customizable-select-polyfill-option')) {
    customElements.define('customizable-select-polyfill-option', CustomizableSelectPolyfillOption);
  }

  if (!customElements.get('customizable-select-polyfill-optgroup')) {
    customElements.define(
      'customizable-select-polyfill-optgroup',
      CustomizableSelectPolyfillOptgroup
    );
  }

  if (!customElements.get('customizable-select-polyfill-selectedcontent')) {
    customElements.define(
      'customizable-select-polyfill-selectedcontent',
      CustomizableSelectPolyfillSelectedContent
    );
  }
}

export { CustomizableSelectPolyfill, CustomizableSelectPolyfillOption };
