export interface FakeCloseWatcher {
  onclose: (() => void) | null;
  destroyed: boolean;
}

/**
 * Replaces `CloseWatcher` while `run` executes and passes it every watcher created.
 * Browsers only send a close request, such as Android's Back, for a real user action.
 * Call a watcher's `onclose` to stand in for one.
 */
export async function withFakeCloseWatcher(
  run: (watchers: FakeCloseWatcher[]) => Promise<void>,
): Promise<void> {
  const watchers: FakeCloseWatcher[] = [];
  const global = globalThis as { CloseWatcher?: unknown };
  const original = global.CloseWatcher;

  global.CloseWatcher = class implements FakeCloseWatcher {
    onclose: (() => void) | null = null;
    destroyed = false;

    constructor() {
      watchers.push(this);
    }

    destroy() {
      this.destroyed = true;
    }
  };

  try {
    await run(watchers);
  } finally {
    global.CloseWatcher = original;
  }
}
