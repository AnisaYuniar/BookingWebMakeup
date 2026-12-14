const ENTRY_KEY = "__nichaTransitionEntry";

/** Keep offsets per browser entry, including repeated URLs and panel query tabs. */
export function createTransitionHistory() {
  const history = window.history;
  const push = history.pushState;
  const replace = history.replaceState;
  const positions = new Map<string, number>();
  let entry = history.state?.[ENTRY_KEY] ?? crypto.randomUUID();
  let traversing = false;
  let disposed = false;
  replace.call(history, { ...history.state, [ENTRY_KEY]: entry }, "");

  const capture = () => {
    if (!traversing && !disposed) positions.set(entry, window.scrollY);
  };
  const pushState: History["pushState"] = function (data, unused, url) {
    capture();
    entry = crypto.randomUUID();
    push.call(history, { ...data, [ENTRY_KEY]: entry }, unused, url);
  };
  const replaceState: History["replaceState"] = function (data, unused, url) {
    replace.call(history, { ...data, [ENTRY_KEY]: entry }, unused, url);
  };
  history.pushState = pushState;
  history.replaceState = replaceState;

  return {
    capture,
    offset: () => positions.get(entry),
    traverse(state: unknown, callback: () => void) {
      capture();
      entry = (state as Record<string, string> | null)?.[ENTRY_KEY] ?? crypto.randomUUID();
      traversing = true;
      try { callback(); } finally { traversing = false; }
    },
    dispose() {
      disposed = true;
      if (history.pushState === pushState) history.pushState = push;
      if (history.replaceState === replaceState) history.replaceState = replace;
      positions.clear();
    },
  };
}
