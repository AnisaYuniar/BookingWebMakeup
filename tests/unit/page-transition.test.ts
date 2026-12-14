import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getTransitionTitle, shouldAnimateTransition } from "@/motion/transition-routes";
import { PageTransitionController, type TransitionDriver } from "@/motion/transition-controller";

describe("transition destinations", () => {
  it.each([
    ["/", "Nicha"], ["/lookbook", "Gallery"], ["/lookbook/dewy-silk-bridal", "Gallery"],
    ["/about", "Artist"], ["/packages", "Packages"], ["/find-me", "Find Me"],
    ["/login?next=/dashboard", "Login"], ["/book#schedule", "Book Session"],
    ["/guest/payment/NCHA-123?token=private", "Payment"], ["/dashboard/payment/NCHA-123", "Payment"],
    ["/track", "Track Ticket"], ["/track/NCHA-123", "Track Ticket"],
    ["/dashboard", "Dashboard"], ["/admin/orders", "Admin"],
  ])("labels %s as %s without exposing ticket data", (path, title) => expect(getTransitionTitle(path)).toBe(title));

  it("skips same-page changes and internal panels while animating cross-area navigation", () => {
    expect(shouldAnimateTransition("/", "/lookbook")).toBe(true);
    expect(shouldAnimateTransition("/book", "/guest/payment/ABC")).toBe(true);
    expect(shouldAnimateTransition("/dashboard", "/")).toBe(true);
    expect(shouldAnimateTransition("/dashboard", "/admin")).toBe(true);
    expect(shouldAnimateTransition("/admin", "/admin/orders")).toBe(false);
    expect(shouldAnimateTransition("/dashboard", "/dashboard/payment/ABC")).toBe(false);
    expect(shouldAnimateTransition("/dashboard?view=overview", "/dashboard?view=bookings")).toBe(false);
    expect(shouldAnimateTransition("/book", "/book#schedule")).toBe(false);
    expect(shouldAnimateTransition("/", "https://example.com")).toBe(false);
    expect(shouldAnimateTransition("/", "mailto:hello@example.com")).toBe(false);
  });
});

describe("transition coordination", () => {
  let driver: TransitionDriver;
  let controller: PageTransitionController;
  beforeEach(async () => {
    vi.useFakeTimers();
    driver = { cover: vi.fn(async () => {}), title: vi.fn(async () => {}), reveal: vi.fn(async () => {}),
      reset: vi.fn(), lock: vi.fn(), unlock: vi.fn(), prepare: vi.fn(), commit: vi.fn() };
    controller = new PageTransitionController(driver, "/login");
    const initial = controller.start(Promise.resolve());
    await vi.advanceTimersByTimeAsync(400);
    await initial;
    vi.clearAllMocks();
  });
  afterEach(() => { controller.dispose(); vi.useRealTimers(); });

  it("closes before navigation, waits for route commit, and unlocks after reveal", async () => {
    const completed = controller.navigate("/lookbook");
    expect(controller.getSnapshot().phase).toBe("covering");
    await vi.advanceTimersByTimeAsync(0);
    expect(driver.commit).toHaveBeenCalledWith("/lookbook", false);
    expect(controller.getSnapshot().phase).toBe("covered");
    expect(driver.reveal).not.toHaveBeenCalled();
    controller.routeCommitted("/lookbook");
    await vi.advanceTimersByTimeAsync(400);
    await completed;
    expect(driver.title).toHaveBeenCalledWith("Gallery");
    expect(controller.getSnapshot()).toMatchObject({ phase: "idle", ready: true });
    expect(driver.unlock).toHaveBeenCalled();
  });

  it("ignores an older route commit while covering a newer navigation", async () => {
    const completed = controller.navigate("/");
    controller.routeCommitted("/admin/orders");
    await vi.advanceTimersByTimeAsync(0);
    expect(driver.reveal).not.toHaveBeenCalled();
    controller.routeCommitted("/");
    await vi.advanceTimersByTimeAsync(400);
    await completed;
    expect(driver.title).toHaveBeenLastCalledWith("Nicha");
  });

  it("shows Welcome once only after a login redirect succeeds", async () => {
    controller.beginLogin();
    await vi.advanceTimersByTimeAsync(0);
    expect(driver.title).not.toHaveBeenCalledWith("Welcome");
    controller.routeCommitted("/dashboard");
    await vi.advanceTimersByTimeAsync(400);
    expect(driver.title).toHaveBeenCalledWith("Welcome");
    expect(controller.getSnapshot().phase).toBe("idle");
    controller.routeCommitted("/dashboard/payment/ABC");
    await vi.advanceTimersByTimeAsync(400);
    expect(vi.mocked(driver.title).mock.calls.filter(([title]) => title === "Welcome")).toHaveLength(1);
  });

  it("rolls back failed login and does not greet an existing-session redirect", async () => {
    controller.beginLogin();
    await vi.advanceTimersByTimeAsync(0);
    await controller.cancelLogin();
    expect(controller.getSnapshot().phase).toBe("idle");
    controller.routeCommitted("/dashboard");
    await vi.advanceTimersByTimeAsync(400);
    expect(driver.title).not.toHaveBeenCalledWith("Welcome");
  });

  it("coalesces rapid clicks and recovers a stalled route after eight seconds", async () => {
    const first = controller.navigate("/about");
    void controller.navigate("/packages");
    await vi.advanceTimersByTimeAsync(0);
    expect(driver.commit).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(8100);
    await first;
    expect(controller.getSnapshot().phase).toBe("idle");
    expect(driver.reset).toHaveBeenCalled();
    expect(driver.unlock).toHaveBeenCalled();
  });

  it("unlocks a slow login after eight seconds but greets its eventual successful redirect", async () => {
    controller.beginLogin();
    await vi.advanceTimersByTimeAsync(8100);
    expect(controller.getSnapshot().phase).toBe("idle");
    expect(driver.unlock).toHaveBeenCalled();
    controller.routeCommitted("/dashboard");
    await vi.advanceTimersByTimeAsync(400);
    expect(driver.title).toHaveBeenCalledWith("Welcome");
    expect(driver.cover).toHaveBeenLastCalledWith("Welcome", true);
  });

  it("clears a timed-out login intent when the user chooses another page", async () => {
    controller.beginLogin();
    await vi.advanceTimersByTimeAsync(8100);
    void controller.navigate("/about");
    await vi.advanceTimersByTimeAsync(0);
    controller.routeCommitted("/about");
    await vi.advanceTimersByTimeAsync(400);
    expect(driver.title).toHaveBeenCalledWith("Artist");
    expect(driver.title).not.toHaveBeenCalledWith("Welcome");
  });

  it("unlocks failed login even if its rollback animation fails", async () => {
    controller.beginLogin();
    await vi.advanceTimersByTimeAsync(0);
    vi.mocked(driver.reveal).mockRejectedValueOnce(new Error("interrupted animation"));
    await expect(controller.cancelLogin()).resolves.toBeUndefined();
    expect(controller.getSnapshot().phase).toBe("idle");
    expect(driver.reset).toHaveBeenCalled();
    expect(driver.unlock).toHaveBeenCalled();
  });

  it("uses the Welcome intent for registration only after a session is confirmed", async () => {
    const completed = controller.navigate("/dashboard", { replace: true, intent: "welcome" });
    expect(driver.cover).toHaveBeenCalledWith("Welcome", false);
    await vi.advanceTimersByTimeAsync(0);
    expect(driver.commit).toHaveBeenCalledWith("/dashboard", true);
    controller.routeCommitted("/dashboard");
    await vi.advanceTimersByTimeAsync(400);
    await completed;
    expect(driver.title).toHaveBeenCalledWith("Welcome");
  });
});
