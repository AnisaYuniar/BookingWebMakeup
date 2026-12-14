/** Preserve the original bounded asset wait without a second visual loader. */
export function waitForCriticalAssets(signal?: AbortSignal): Promise<void> {
  const images = Array.from(document.querySelectorAll<HTMLImageElement>("img[data-critical], [data-intro] img"));
  return new Promise((resolve) => {
    const finish = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener("abort", finish);
      resolve();
    };
    const timer = window.setTimeout(finish, 1600);
    if (signal?.aborted) { finish(); return; }
    signal?.addEventListener("abort", finish, { once: true });
    void Promise.allSettled([
      document.fonts.ready,
      ...images.map((image) => image.complete ? Promise.resolve() : image.decode()),
    ]).then(finish);
  });
}
