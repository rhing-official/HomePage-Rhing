import { describe, expect, it } from "vitest";
import { DOLLY_FRAMES, MAX_WALK_PRODUCTS, productRange, SCENES, SHADE, type Track } from "./walkTimeline";

const at = ([input, output]: Track, p: number) => {
    if (p <= input[0]) return output[0];
    for (let i = 1; i < input.length; i++) {
        if (p <= input[i]) return output[i - 1] + ((output[i] - output[i - 1]) * (p - input[i - 1])) / (input[i] - input[i - 1]);
    }
    return output[output.length - 1];
};

describe("walkTimeline", () => {
    it("進み具合は、昇順で、0から1の中", () => {
        for (const track of [...SCENES.flatMap((s) => [s.opacity, s.scale]), SHADE, DOLLY_FRAMES]) {
            const [input, output] = track;
            expect(input.length).toBe(output.length);
            expect([...input].sort((a, b) => a - b)).toEqual([...input]);
            expect(input[0]).toBeGreaterThanOrEqual(0);
            expect(input[input.length - 1]).toBeLessThanOrEqual(1);
        }
    });

    it("どの進み具合でも、不透明な場面が有り、端をぼかさない場面は縮まない", () => {
        for (let p = 0; p <= 1; p += 0.005) {
            expect(SCENES.some((s) => at(s.opacity, p) === 1)).toBe(true);
            for (const s of SCENES.filter((s) => !s.feather)) expect(at(s.scale, p)).toBeGreaterThanOrEqual(1);
        }
    });

    it("寄りの暖簾は、重なっている間、戸口の暖簾と大きさ・位置が揃う", () => {
        const [dolly, noren] = SCENES;
        expect(noren.origin).toBe(dolly.origin);
        for (let p = noren.opacity[0][0]; p <= 0.43; p += 0.005) {
            expect(at(noren.scale, p) * 2.17).toBeCloseTo(at(dolly.scale, p), 5);
        }
    });

    it("最後の商品まで、終わりの前に浮かび切る", () => {
        expect(productRange(MAX_WALK_PRODUCTS - 1)[1]).toBeLessThan(1);
    });
});
