// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";

describe("embedAuthState", () => {
    beforeEach(() => {
        vi.resetModules();
    });

    it("#token=が有れば、終わるまで保留中で、終わると通知する", async () => {
        window.location.hash = "#token=abc";
        const m = await import("./embedAuthState");
        expect(m.isEmbedSignInPending()).toBe(true);
        const fn = vi.fn();
        m.subscribeEmbedSignIn(fn);
        m.settleEmbedSignIn();
        expect(m.isEmbedSignInPending()).toBe(false);
        expect(fn).toHaveBeenCalledTimes(1);
    });

    it("#token=が無ければ、保留しない", async () => {
        window.location.hash = "";
        const m = await import("./embedAuthState");
        expect(m.isEmbedSignInPending()).toBe(false);
    });
});
