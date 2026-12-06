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
 * Call `observeRoot()` to follow the control's current form owner within its tree,
 * or `setForm()` to listen to a specific form. The callback runs in the next
 * task because a trusted reset can run microtasks before its native default action. The
 * control's state is read only after the reset has finished. A reset whose `reset`
 * event was canceled, or after which the host wraps another control or the control
 * belongs to another form, is ignored.
 */
export class FormResetController<T extends ResettableControl> implements ReactiveController {
  private _form: HTMLFormElement | null = null;
  private _$resetTarget: Node | null = null;

  private readonly _options: FormResetControllerOptions<T>;

  constructor(host: ReactiveControllerHost, options: FormResetControllerOptions<T>) {
    this._options = options;
    host.addController(this);
  }

  /** The form whose resets are observed, or `null`. */
  get form(): HTMLFormElement | null {
    return this._form ?? (this._$resetTarget ? (this._options.control()?.form ?? null) : null);
  }

  /** Observes resets of `$form`; pass `null` to detach. */
  setForm($form: HTMLFormElement | null): void {
    this._form = $form;
    this._setResetTarget($form);
  }

  /** Observes resets in the control's tree, including when its form owner changes. */
  observeRoot($root: Node): void {
    this._form = null;
    this._setResetTarget($root);
  }

  hostDisconnected(): void {
    this.setForm(null);
  }

  private _setResetTarget($target: Node | null): void {
    if ($target === this._$resetTarget) {
      return;
    }

    this._$resetTarget?.removeEventListener('reset', this._onReset, true);
    this._$resetTarget = $target;
    $target?.addEventListener('reset', this._onReset, true);
  }

  private readonly _onReset = (event: Event): void => {
    const $form = event.target;
    const $target = event.currentTarget;
    const $control = this._options.control();

    if (!$control || $control.form !== $form) {
      return;
    }

    setTimeout(() => {
      if (
        !event.defaultPrevented &&
        this._$resetTarget === $target &&
        $control === this._options.control() &&
        $control.form === $form
      ) {
        this._options.onReset($control);
      }
    }, 0);
  };
}
