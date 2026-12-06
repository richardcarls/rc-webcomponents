import type { ReactiveController, ReactiveControllerHost } from 'lit';

/** A native control that a form reset restores. */
export type ResettableControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

export interface FormResetControllerOptions<T extends ResettableControl> {
  /** Returns the native control the host wraps now. */
  control: () => T | null | undefined;
  /** Adopts the control's native state after an uncanceled reset of its form. */
  onReset: (control: T) => void;
}

/**
 * Calls back after an uncanceled reset of the wrapped native control's form, once
 * the browser has restored the control's default state.
 *
 * Call `setForm()` with the control's form whenever it connects, moves, or changes
 * its `form` attribute, and `setForm(null)` to detach. The callback runs in the next
 * task: a trusted reset can run microtasks before its native default action, so the
 * control's state is read only after the reset has finished. A reset whose `reset`
 * event was canceled, or after which the host wraps another control or the control
 * belongs to another form, is ignored.
 */
export class FormResetController<T extends ResettableControl> implements ReactiveController {
  private _form: HTMLFormElement | null = null;

  private readonly _options: FormResetControllerOptions<T>;

  constructor(host: ReactiveControllerHost, options: FormResetControllerOptions<T>) {
    this._options = options;
    host.addController(this);
  }

  /** The form whose resets are observed, or `null`. */
  get form(): HTMLFormElement | null {
    return this._form;
  }

  /** Observes resets of `$form`; pass `null` to detach. */
  setForm($form: HTMLFormElement | null): void {
    if ($form === this._form) {
      return;
    }

    this._form?.removeEventListener('reset', this._onReset);
    this._form = $form;
    $form?.addEventListener('reset', this._onReset);
  }

  hostDisconnected(): void {
    this.setForm(null);
  }

  private readonly _onReset = (event: Event): void => {
    const $form = event.currentTarget;
    const $control = this._options.control();

    setTimeout(() => {
      if (
        !event.defaultPrevented &&
        $control &&
        $control === this._options.control() &&
        $control.form === $form
      ) {
        this._options.onReset($control);
      }
    }, 0);
  };
}
