import { describe, expect, it } from "vitest";
import { carouselLayout } from "./carouselLayout";

describe("carouselLayout", () => {
    it("画面の横を埋めない時は、静止する", () => {
        expect(carouselLayout(1440, 286.4, 5)).toEqual({ moving: false, copies: 1 });
    });

    it("1枚の時は、画面より幅が広くても、静止する", () => {
        expect(carouselLayout(390, 398, 1)).toEqual({ moving: false, copies: 1 });
    });

    it("ループに足りる枚数が有る時は、そのまま送る", () => {
        expect(carouselLayout(390, 382, 3)).toEqual({ moving: true, copies: 1 });
    });

    it("埋まるがループに足りない時は、並びを足す", () => {
        expect(carouselLayout(768, 380, 3)).toEqual({ moving: true, copies: 2 });
        expect(carouselLayout(1000, 200, 5)).toEqual({ moving: true, copies: 2 });
    });

    it("測る前は、静止する", () => {
        expect(carouselLayout(0, 0, 5)).toEqual({ moving: false, copies: 1 });
    });
});
