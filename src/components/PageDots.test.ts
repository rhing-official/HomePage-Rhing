import { describe, expect, it } from "vitest";
import { makeDots } from "./PageDots";

describe("makeDots", () => {
    it("どの幅でも、水玉同士が重ならない", () => {
        for (const seed of [1, 2, 3, 12345, 987654321, 4294967295]) {
            const dots = makeDots(seed);
            expect(dots.length).toBeGreaterThan(30);
            for (const width of [320, 390, 768, 1280, 1920]) {
                for (let i = 0; i < dots.length; i++) {
                    for (let j = i + 1; j < dots.length; j++) {
                        const a = dots[i];
                        const b = dots[j];
                        const dx = ((a.left - b.left) / 100) * width + (a.size - b.size) / 2;
                        const dy = a.top - b.top + (a.size - b.size) / 2;
                        expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual((a.size + b.size) / 2);
                    }
                }
            }
        }
    });

    it("同じ種なら、同じ並びになる", () => {
        expect(makeDots(42)).toEqual(makeDots(42));
    });
});
