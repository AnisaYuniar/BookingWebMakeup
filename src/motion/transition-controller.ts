import { getTransitionTitle, shouldAnimateTransition, type TransitionIntent } from "./transition-routes";

export type TransitionPhase = "idle" | "covering" | "covered" | "revealing";
export type NavigateOptions = { replace?: boolean; intent?: TransitionIntent };
export type TransitionDriver = {
  cover: (label: string, initial?: boolean) => Promise<void>;
  title: (label: string) => Promise<void>;
  reveal: () => Promise<void>;
  reset: () => void;
  lock: () => void;
  unlock: () => void;
  prepare: (options: { resetScroll: boolean }) => void;
  commit: (href: string, replace: boolean) => void;
};

type Journey = {
  kind: "initial" | "navigation" | "login" | "history";
  covered: Promise<void>;
  done: () => void;
  completion: Promise<void>;
  intent?: TransitionIntent;
  finishing: boolean;
  navigationIssued?: boolean;
};

/** Route commits and authentication results meet here, independently of GSAP/React. */
export class PageTransitionController {
  private snapshot = { phase: "covered" as TransitionPhase, label: "Nicha", ready: false };
  private listeners = new Set<() => void>();
  private active?: Journey;
  private watchdog?: ReturnType<typeof setTimeout>;
  private holdTimer?: ReturnType<typeof setTimeout>;
  private releaseHold?: () => void;
  private disposed = false;
  private pendingLogin = false;

  constructor(private driver: TransitionDriver, private path: string) {}

  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };

  private publish(phase: TransitionPhase, label = this.snapshot.label) {
    this.snapshot = { phase, label, ready: phase === "idle" };
    this.listeners.forEach((listener) => listener());
  }

  private clearHold() {
    clearTimeout(this.holdTimer);
    this.releaseHold?.();
    this.releaseHold = undefined;
  }

  private create(kind: Journey["kind"], label: string, initial = false, intent?: TransitionIntent) {
    let done = () => {};
    const completion = new Promise<void>((resolve) => { done = resolve; });
    const journey: Journey = { kind, covered: Promise.resolve(), completion, done, intent, finishing: false };
    this.active = journey;
    this.driver.lock();
    this.publish(initial ? "covered" : "covering", label);
    journey.covered = this.driver.cover(label, initial).then(() => {
      if (this.active === journey && !journey.finishing) this.publish("covered");
    });
    clearTimeout(this.watchdog);
    this.watchdog = setTimeout(() => this.recover(), 8000);
    return journey;
  }

  private async finish(journey: Journey, label: string, resetScroll: boolean) {
    if (journey.finishing) return;
    journey.finishing = true;
    try {
      await journey.covered;
      if (this.active !== journey || this.disposed) return;
      this.publish("covered", label);
      await this.driver.title(label);
      if (this.active !== journey || this.disposed) return;
      this.driver.prepare({ resetScroll });
      await new Promise<void>((resolve) => {
        this.releaseHold = resolve;
        this.holdTimer = setTimeout(() => { this.releaseHold = undefined; resolve(); }, 350);
      });
      if (this.active !== journey || this.disposed) return;
      this.publish("revealing");
      await this.driver.reveal();
      if (this.active !== journey || this.disposed) return;
      clearTimeout(this.watchdog);
      this.active = undefined;
      this.driver.unlock();
      this.publish("idle");
      journey.done();
    } catch {
      if (this.active === journey) this.recover();
    }
  }

  async start(assets: Promise<unknown>) {
    const journey = this.create("initial", "Nicha", true);
    await assets.catch(() => {});
    if (this.active === journey) void this.finish(journey, "Nicha", false);
    return journey.completion;
  }

  navigate(href: string, options: NavigateOptions = {}): Promise<void> {
    if (this.disposed || this.active) return Promise.resolve();
    this.pendingLogin = false;
    if (!options.intent && !shouldAnimateTransition(this.path, href)) {
      this.driver.commit(href, Boolean(options.replace));
      return Promise.resolve();
    }
    const label = options.intent === "welcome" ? "Welcome" : getTransitionTitle(href);
    const journey = this.create("navigation", label, false, options.intent);
    journey.navigationIssued = false;
    void journey.covered.then(() => {
      if (this.active === journey && !this.disposed) {
        journey.navigationIssued = true;
        this.driver.commit(href, Boolean(options.replace));
      }
    }).catch(() => { if (this.active === journey) this.recover(); });
    return journey.completion;
  }

  beginLogin() {
    if (this.active || this.disposed) return;
    this.pendingLogin = true;
    // The blank title keeps Welcome private to a successful redirect.
    const journey = this.create("login", "");
    void journey.covered.catch(() => { if (this.active === journey) this.recover(); });
  }

  async cancelLogin() {
    this.pendingLogin = false;
    const journey = this.active;
    if (journey?.kind !== "login") return;
    journey.finishing = true;
    this.clearHold();
    this.publish("revealing", "");
    try {
      this.driver.prepare({ resetScroll: false });
      await this.driver.reveal();
    } catch {
      if (this.active === journey) this.recover();
      return;
    }
    if (this.disposed || this.active !== journey) return;
    clearTimeout(this.watchdog);
    this.active = undefined;
    this.driver.unlock();
    this.publish("idle", "");
    journey.done();
  }

  historyTraversal(href: string) {
    if (this.disposed || !shouldAnimateTransition(this.path, href)) return;
    this.pendingLogin = false;
    if (this.active) this.recover();
    const journey = this.create("history", getTransitionTitle(href), true);
    void journey.covered.catch(() => { if (this.active === journey) this.recover(); });
  }

  routeCommitted(pathname: string) {
    if (this.disposed || pathname === this.path) return;
    const previous = this.path;
    this.path = pathname;
    let journey = this.active;
    // An earlier unanimated navigation can finish while this sweep is still closing.
    // Only accept the destination after this coordinator has actually requested it.
    if (journey?.kind === "navigation" && journey.navigationIssued === false) return;
    if (!journey) {
      if (!shouldAnimateTransition(previous, pathname)) return;
      journey = this.create("navigation", this.pendingLogin ? "Welcome" : getTransitionTitle(pathname), true);
    }
    if (journey.kind === "initial") return;
    const label = this.pendingLogin || journey.intent === "welcome" ? "Welcome" : getTransitionTitle(pathname);
    this.pendingLogin = false;
    void this.finish(journey, label, journey.kind !== "history");
  }

  private recover() {
    clearTimeout(this.watchdog);
    this.clearHold();
    const journey = this.active;
    this.active = undefined;
    this.driver.reset();
    this.driver.prepare({ resetScroll: false });
    this.driver.unlock();
    this.publish("idle", "");
    journey?.done();
  }

  dispose() {
    this.disposed = true;
    clearTimeout(this.watchdog);
    this.clearHold();
    this.active?.done();
    this.active = undefined;
    this.driver.reset();
    this.driver.unlock();
    this.listeners.clear();
  }
}
