import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { particleOpacity, setParticleTheme, THEME_FADE_MS } from "./particleTheme";

let frames: FrameRequestCallback[] = [];
function frame(now: number) {
    const run = frames;
    frames = [];
    run.forEach((f) => f(now));
}

beforeEach(() => {
    frames = [];
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
    vi.stubGlobal("cancelAnimationFrame", () => (frames = []));
});
afterEach(() => vi.unstubAllGlobals());

describe("setParticleTheme", () => {
    it("粒子の位置を変えずに、不透明度を徐々に差し替える", () => {
        const light = particleOpacity(false);
        const dark = particleOpacity(true);
        const particle = { position: { x: 10, y: 20 }, opacity: { value: light.dot }, options: { links: { opacity: light.link } } };
        const actualOptions = { particles: { opacity: { value: light.dot }, links: { opacity: light.link } }, interactivity: { modes: { grab: { links: { opacity: light.grab } } } } };
        setParticleTheme({ actualOptions, particles: { filter: () => [particle] } }, true);

        // 切り替えた瞬間は、元の濃さのまま
        frame(0);
        expect(particle.options.links.opacity).toBeCloseTo(light.link);
        frame(THEME_FADE_MS / 2);
        expect(particle.options.links.opacity).toBeCloseTo((light.link + dark.link) / 2);
        frame(THEME_FADE_MS);
        expect(particle).toEqual({ position: { x: 10, y: 20 }, opacity: { value: dark.dot }, options: { links: { opacity: dark.link } } });
        expect(actualOptions.particles.links.opacity).toBe(dark.link);
        expect(actualOptions.interactivity.modes.grab.links.opacity).toBe(dark.grab);
        expect(frames.length).toBe(0);
    });
});
