import type { ReactiveControllerHost } from 'lit';
import { afterEach, expect, test, vi } from 'vitest';

import { FormResetController } from './FormResetController.js';

type FakeHost = ReactiveControllerHost & { controllers: unknown[] };

function createHost(): FakeHost {
  const host: FakeHost = {
    controllers: [],
    addController(controller) {
      host.controllers.push(controller);
    },
    removeController() {},
    requestUpdate() {},
    updateComplete: Promise.resolve(true),
  };

  return host;
}

function createForm(): { $form: HTMLFormElement; $input: HTMLInputElement } {
  const $form = document.createElement('form');
  const $input = document.createElement('input');

  $input.defaultValue = 'initial';
  $form.append($input);
  document.body.append($form);

  return { $form, $input };
}

const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
  document.body.replaceChildren();
});

test('calls back after the native reset restores the control', async () => {
  const { $form, $input } = createForm();
  const seen: string[] = [];
  const controller = new FormResetController(createHost(), {
    control: () => $input,
    onReset: ($control) => seen.push($control.value),
  });

  controller.setForm($form);
  $input.value = 'edited';
  $form.reset();
  await nextTask();

  expect(seen).toEqual(['initial']);
});

test('ignores a canceled reset', async () => {
  const { $form, $input } = createForm();
  const onReset = vi.fn();
  const controller = new FormResetController(createHost(), { control: () => $input, onReset });

  controller.setForm($form);
  $form.addEventListener('reset', (event) => event.preventDefault());
  $form.reset();
  await nextTask();

  expect(onReset).not.toHaveBeenCalled();
});

test('ignores a reset after the control is replaced or moves to another form', async () => {
  const { $form, $input } = createForm();
  const onReset = vi.fn();
  let $current: HTMLInputElement = $input;
  const controller = new FormResetController(createHost(), { control: () => $current, onReset });

  controller.setForm($form);
  $form.reset();
  $current = document.createElement('input');
  await nextTask();

  $current = $input;
  $form.reset();
  document.createElement('form').append($input);
  await nextTask();

  expect(onReset).not.toHaveBeenCalled();
});

test('detaches on setForm(null) and when the host disconnects', async () => {
  const { $form, $input } = createForm();
  const onReset = vi.fn();
  const controller = new FormResetController(createHost(), { control: () => $input, onReset });

  controller.setForm($form);
  controller.setForm(null);
  $form.reset();
  await nextTask();

  controller.setForm($form);
  controller.hostDisconnected();
  $form.reset();
  await nextTask();

  expect(controller.form).toBeNull();
  expect(onReset).not.toHaveBeenCalled();
});
