import { defineCustomizableSelectPolyfill } from './customizable-select-polyfill.ts';

/**
 * How the select renders.
 *
 * - native: appearance: base-select makes the select customizable; the markup
 *   is the canonical <select><button><selectedcontent></button><option>. For
 *   multiple this is the dropdown mode defined in whatwg/html#12069.
 * - polyfill: the vendored customizable-select-polyfill custom elements mirror
 *   that structure where the browser lacks the flavor yet.
 */
export type SelectRenderMode = 'native' | 'polyfill';

const probeCache = new Map<'single' | 'multiple', boolean>();

let override: SelectRenderMode | undefined;

/**
 * Renders the canonical markup off-screen and checks whether the browser lays
 * out the select button's contents. Without the flavor's dropdown mode the
 * author button is not rendered: <select multiple> yields an inline listbox
 * and a browser without appearance: base-select ignores the opt-in entirely.
 * The button element itself is not a reliable probe: supporting browsers give
 * it display: contents (verified on Chrome 158), so the check targets a child
 * span instead.
 */
function probeNativeDropdown(multiple: boolean): boolean {
  // @typescript-eslint/no-unnecessary-condition: the DOM types assume a
  // browser, this guard covers non-browser evaluation.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (globalThis.window === undefined || globalThis.document === undefined) {
    // native markup only: without JS the polyfill elements would be inert,
    // while a real select degrades to the browser's own rendering
    return true;
  }

  if (!CSS.supports('appearance', 'base-select')) {
    return false;
  }

  const key = multiple ? 'multiple' : 'single';
  const cached = probeCache.get(key);

  if (cached !== undefined) {
    return cached;
  }

  const container = document.createElement('div');

  container.style.position = 'fixed';
  container.style.insetBlockStart = '0';
  container.style.insetInlineStart = '0';
  container.style.visibility = 'hidden';
  container.style.pointerEvents = 'none';

  const select = document.createElement('select');

  select.style.appearance = 'base-select';

  if (multiple) {
    select.multiple = true;
    select.size = 1;
  }

  const button = document.createElement('button');
  const marker = document.createElement('span');

  marker.textContent = 'x';
  button.append(marker);

  const option = document.createElement('option');

  option.value = 'x';

  select.append(button, option);
  container.append(select);
  document.body.append(container);

  const rendered = marker.getClientRects().length > 0;

  container.remove();
  probeCache.set(key, rendered);

  return rendered;
}

/**
 * Test seam: force a mode for every select, or clear with undefined.
 */
export function setSelectModeOverride(mode?: SelectRenderMode) {
  override = mode;
}

export function detectSelectMode(multiple: boolean): SelectRenderMode {
  if (override) {
    if (override === 'polyfill') {
      defineCustomizableSelectPolyfill();
    }

    return override;
  }

  if (probeNativeDropdown(multiple)) {
    return 'native';
  }

  defineCustomizableSelectPolyfill();

  return 'polyfill';
}
