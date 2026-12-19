import { tracked } from '@glimmer/tracking';
import { array } from '@ember/helper';
import { click, render, rerender, select, triggerKeyEvent } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';

import sinon from 'sinon';

import { Select } from '#src';
import { setSelectModeOverride } from '#src/-private/select.ts';
import { SelectPageObject } from '#test-support';

module('Rendering | Controls | <Select>', function (hooks) {
  setupRenderingTest(hooks);

  test('it renders with defaults', async function (assert) {
    await render(<template><Select /></template>);

    const input = new SelectPageObject();

    assert.dom(input.control).exists();
    assert.dom(input.control).isNotDisabled();
  });

  test('html attributes work', async function (assert) {
    await render(<template><Select name="form-name" /></template>);

    const input = new SelectPageObject();

    assert.dom(input.control).hasAttribute('name', 'form-name');
  });

  test('disabling the input', async function (assert) {
    await render(<template><Select disabled /></template>);

    const input = new SelectPageObject();

    assert.dom(input.control).isDisabled();

    await render(<template><Select @disabled={{true}} /></template>);

    assert.dom(input.control).isDisabled();
  });

  module('Primitive Options', function () {
    test('renders options', async function (assert) {
      await render(
        <template>
          <Select as |s|>
            {{#each (array "Banana" "Apple" "Pear") as |item|}}
              <s.Option @value={{item}} />
            {{/each}}
          </Select>
        </template>
      );

      const input = new SelectPageObject();

      assert.dom(input.$option).hasText('Banana');
      assert.dom(input.$option[1]).hasText('Apple');
      assert.dom(input.$option[2]).hasText('Pear');
    });

    test('renders selection', async function (assert) {
      await render(
        <template>
          <Select @value="Apple" as |s|>
            {{#each (array "Banana" "Apple" "Pear") as |item|}}
              <s.Option @value={{item}} />
            {{/each}}
          </Select>
        </template>
      );

      const input = new SelectPageObject();

      assert.dom(input.$option[1]).hasProperty('selected', true);
    });

    test('triggers @update', async function (assert) {
      const handleUpdate = sinon.spy();

      await render(
        <template>
          <Select @update={{handleUpdate}} as |s|>
            {{#each (array "Banana" "Apple" "Pear") as |item|}}
              <s.Option @value={{item}} />
            {{/each}}
          </Select>
        </template>
      );

      const input = new SelectPageObject();

      await select(input, 'Apple');

      assert.ok(handleUpdate.calledWith('Apple'));
    });
  });

  module('Complex Items', function () {
    type Fruit = { id: number; name: string };

    const items: Fruit[] = [
      {
        id: 1234,
        name: 'Banana'
      },
      {
        id: 46,
        name: 'Apple'
      },
      {
        id: 98,
        name: 'Pear'
      }
    ];

    test('renders items', async function (assert) {
      await render(
        <template>
          <Select as |s|>
            {{#each items as |item|}}
              <s.Option @value={{item.id}}>{{item.name}}</s.Option>
            {{/each}}
          </Select>
        </template>
      );

      const input = new SelectPageObject();

      assert.dom(input.$option).hasText('Banana');
      assert.dom(input.$option[1]).hasText('Apple');
      assert.dom(input.$option[2]).hasText('Pear');
    });

    test('renders selection', async function (assert) {
      const selection = items[1];

      await render(
        <template>
          <Select @value={{selection.id}} as |s|>
            {{#each items as |item|}}
              <s.Option @value={{item.id}}>{{item.name}}</s.Option>
            {{/each}}
          </Select>
        </template>
      );

      const input = new SelectPageObject();

      assert.dom(input.$option[1]).hasProperty('selected', true);
    });

    test('triggers @update', async function (assert) {
      const handleUpdate = sinon.spy();

      await render(
        <template>
          <Select @update={{handleUpdate}} as |s|>
            {{#each items as |item|}}
              <s.Option @value={{item.id}}>{{item.name}}</s.Option>
            {{/each}}
          </Select>
        </template>
      );

      const input = new SelectPageObject();

      await select(input, String(items[1]?.id));

      assert.ok(handleUpdate.calledWith(String(items[1]?.id)));
    });
  });

  module('Multiple', function (lifecycle) {
    // The behavior suite drives the polyfill fallback, which every current
    // browser uses until the multiple dropdown mode of customizable select
    // ships. The native path is covered by the markup shape test and stories.
    lifecycle.beforeEach(function () {
      setSelectModeOverride('polyfill');
    });

    lifecycle.afterEach(function () {
      setSelectModeOverride(undefined);
    });

    module('Behavior', function () {
      test('invoking the trigger toggles the panel', async function (assert) {
        await render(
          <template>
            <Select @multiple={{true}} as |s|>
              {{#each (array "Banana" "Apple" "Pear") as |item|}}
                <s.Option @value={{item}} />
              {{/each}}
            </Select>
          </template>
        );

        const input = new SelectPageObject();
        const host = input.control;

        await input.open();
        assert.true(input.opened);

        await click(host);
        assert.false(input.opened, 'pressing the trigger closes');

        await click(host);
        assert.true(input.opened, 'pressing again opens');

        host.focus();
        await triggerKeyEvent(host, 'keydown', 'Enter');
        assert.false(input.opened, 'Enter on the trigger closes');
      });

      test('closing the panel returns focus to the trigger', async function (assert) {
        await render(
          <template>
            <Select @multiple={{true}} as |s|>
              {{#each (array "Banana" "Apple" "Pear") as |item|}}
                <s.Option @value={{item}} />
              {{/each}}
            </Select>
          </template>
        );

        const input = new SelectPageObject();
        const host = input.control;

        await input.open();

        const option = input.$option.element;

        if (!option) {
          throw new Error('option not rendered');
        }

        option.focus();
        assert.strictEqual(document.activeElement, option, 'panel owns focus before closing');

        await input.close();

        assert.strictEqual(document.activeElement, host, 'focus returns to the trigger');
      });

      test('disabled control ignores interaction', async function (assert) {
        const handleUpdate = sinon.spy();

        await render(
          <template>
            <Select @multiple={{true}} @disabled={{true}} @update={{handleUpdate}} as |s|>
              {{#each (array "Banana" "Apple" "Pear") as |item|}}
                <s.Option @value={{item}} />
              {{/each}}
            </Select>
          </template>
        );

        const input = new SelectPageObject();

        await input.open();

        assert.false(input.opened);
        assert.notOk(handleUpdate.called);
      });
    });

    module('Selection', function () {
      test('toggling options emits arrays and keeps the picker open', async function (assert) {
        const handleUpdate = sinon.spy();

        await render(
          <template>
            <Select @multiple={{true}} @update={{handleUpdate}} as |s|>
              {{#each (array "Banana" "Apple" "Pear") as |item|}}
                <s.Option @value={{item}} />
              {{/each}}
            </Select>
          </template>
        );

        const input = new SelectPageObject();

        await input.open();
        assert.true(input.opened);

        await input.toggle('Apple');
        assert.ok(handleUpdate.calledWith(['Apple']), 'first selection');

        await input.toggle('Pear');
        assert.ok(handleUpdate.calledWith(['Apple', 'Pear']), 'second selection');
        assert.true(input.opened, 'picker stays open');

        await input.toggle('Apple');
        assert.ok(handleUpdate.lastCall.calledWith(['Pear']), 'un-ticking removes');
      });

      test('unticking a selected option with the keyboard removes the value', async function (assert) {
        const handleUpdate = sinon.spy();

        await render(
          <template>
            <Select
              @multiple={{true}}
              @value={{array "Apple" "Pear"}}
              @update={{handleUpdate}}
              as |s|
            >
              {{#each (array "Banana" "Apple" "Pear") as |item|}}
                <s.Option @value={{item}} />
              {{/each}}
            </Select>
          </template>
        );

        const input = new SelectPageObject();

        await input.open();

        const apple = input.$option[1]?.element;

        if (!apple) {
          throw new Error('Apple option not rendered');
        }

        apple.focus();
        await triggerKeyEvent(apple, 'keydown', ' ');

        assert.ok(handleUpdate.calledWith(['Pear']), 'Space unticks the selected option');
        assert.strictEqual(input.$selectedValue.length, 1, 'the value is gone from the control');
        assert.true(input.opened, 'the panel stays open while unticking');
      });

      test('renders selected values for a given value', async function (assert) {
        const value = ['Apple', 'Pear'];

        await render(
          <template>
            <Select @multiple={{true}} @value={{value}} as |s|>
              {{#each (array "Banana" "Apple" "Pear") as |item|}}
                <s.Option @value={{item}} />
              {{/each}}
            </Select>
          </template>
        );

        const input = new SelectPageObject();

        assert.strictEqual(input.$selectedValue.length, 2);

        // order mirrors the option order, not the @value array
        assert.dom(input.$selectedValue[0]).hasText('Apple');
        assert.dom(input.$selectedValue[1]).hasText('Pear', 'rendered values follow option order');
      });

      test('the × removes a selected value', async function (assert) {
        const handleUpdate = sinon.spy();

        await render(
          <template>
            <Select
              @multiple={{true}}
              @value={{array "Apple" "Pear"}}
              @update={{handleUpdate}}
              as |s|
            >
              {{#each (array "Banana" "Apple" "Pear") as |item|}}
                <s.Option @value={{item}} />
              {{/each}}
            </Select>
          </template>
        );

        const input = new SelectPageObject();

        await input.removeSelectedValue('Apple');

        assert.ok(handleUpdate.calledWith(['Pear']), '@update receives the rest');
        assert.strictEqual(input.$selectedValue.length, 1, 'value is gone');
        assert
          .dom(input.$option[1])
          .doesNotHaveClass('checked', 'picker option is un-ticked again');
        assert.false(input.opened, 'picker did not open');
      });

      test('Backspace removes the last selected value', async function (assert) {
        const handleUpdate = sinon.spy();

        await render(
          <template>
            <Select
              @multiple={{true}}
              @value={{array "Apple" "Pear"}}
              @update={{handleUpdate}}
              as |s|
            >
              {{#each (array "Banana" "Apple" "Pear") as |item|}}
                <s.Option @value={{item}} />
              {{/each}}
            </Select>
          </template>
        );

        const input = new SelectPageObject();
        const control = input.control;

        control.focus();
        await triggerKeyEvent(control, 'keydown', 'Backspace');

        assert.ok(handleUpdate.calledWith(['Apple']), 'Pear was removed');
        assert.strictEqual(input.$selectedValue.length, 1);
      });

      test('selection follows @value updates', async function (assert) {
        class SelectionBox {
          @tracked value: string[] = ['Apple'];
        }

        const context = new SelectionBox();

        await render(
          <template>
            <Select @multiple={{true}} @value={{context.value}} as |s|>
              {{#each (array "Banana" "Apple" "Pear") as |item|}}
                <s.Option @value={{item}} />
              {{/each}}
            </Select>
          </template>
        );

        const input = new SelectPageObject();

        assert.strictEqual(input.$selectedValue.length, 1);

        context.value = ['Apple', 'Pear', 'Banana'];
        await rerender();

        assert.strictEqual(input.$selectedValue.length, 3);

        context.value = [];
        await rerender();

        assert.dom(input.$selectedValue).doesNotExist();
      });

      test('keyboard activation toggles options', async function (assert) {
        const handleUpdate = sinon.spy();

        await render(
          <template>
            <Select @multiple={{true}} @update={{handleUpdate}} as |s|>
              {{#each (array "Banana" "Apple" "Pear") as |item|}}
                <s.Option @value={{item}} />
              {{/each}}
            </Select>
          </template>
        );

        const input = new SelectPageObject();

        await input.open();

        const apple = input.$option[1]?.element;

        if (!apple) {
          throw new Error('Apple option not rendered');
        }

        apple.focus();
        await triggerKeyEvent(apple, 'keydown', 'Enter');

        assert.ok(handleUpdate.calledWith(['Apple']), 'Enter toggles the focused option');

        await triggerKeyEvent(apple, 'keydown', 'ArrowDown');

        const activeElement = document.activeElement;

        assert.strictEqual(
          activeElement?.getAttribute('value'),
          'Pear',
          'ArrowDown moves to the next option'
        );
      });
    });

    module('Anatomy', function () {
      test('it renders the fallback control', async function (assert) {
        await render(
          <template>
            <Select @multiple={{true}} as |s|>
              {{#each (array "Banana" "Apple" "Pear") as |item|}}
                <s.Option @value={{item}} />
              {{/each}}
            </Select>
          </template>
        );

        const input = new SelectPageObject();

        assert.ok(input.usesPolyfill, 'renders the polyfill element');
        assert.dom(input).hasAttribute('multiple');
        assert.dom(input).hasAttribute('role', 'combobox');
        assert
          .dom(input.$button)
          .hasAttribute('tabindex', '-1', 'button hosts the clickable remove area');
        assert.dom(input.$selectedContent).exists();
        assert.strictEqual(input.$option.length, 3);
        assert
          .dom(input.$selectedValue)
          .doesNotExist('no selected values rendered without a selection');
      });

      test('the × is a pointer-only shortcut, not a keyboard target', async function (assert) {
        await render(
          <template>
            <Select @multiple={{true}} @value={{array "Apple"}} as |s|>
              {{#each (array "Banana" "Apple" "Pear") as |item|}}
                <s.Option @value={{item}} />
              {{/each}}
            </Select>
          </template>
        );

        // the × is created by the polyfill only (native un-ticks in the
        // picker), so it has no page-object accessor; assert it scoped to the
        // control via the page object's root selector
        const removeSelector = `${SelectPageObject.SELECTOR} .select-selected-value-remove`;

        assert.dom(removeSelector).exists();
        assert.dom(removeSelector).hasProperty('tagName', 'SPAN', 'not in the tab order');
        assert.dom(removeSelector).hasAttribute('aria-hidden', 'true');
        assert.dom(removeSelector).doesNotHaveAttribute('tabindex');
      });
    });
  });
});
