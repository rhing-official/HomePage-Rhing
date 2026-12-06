import { describe, expect, it } from "vitest";
import { fitSize, isAnimatedImage } from "./stickerImageCompress";

const bytes = (s: string) => new Uint8Array(Array.from(s).map((c) => c.charCodeAt(0)));

describe("fitSize", () => {
    it("収まっていれば、そのまま", () => {
        expect(fitSize(400, 300, 512)).toEqual({ width: 400, height: 300 });
    });
    it("長辺を上限に合わせ、縦横比を保つ", () => {
        expect(fitSize(4000, 2000, 512)).toEqual({ width: 512, height: 256 });
        expect(fitSize(1000, 3000, 512)).toEqual({ width: 171, height: 512 });
    });
    it("細長い画像でも、辺が0にならない", () => {
        expect(fitSize(10000, 1, 512).height).toBe(1);
    });
});

describe("isAnimatedImage", () => {
    it("GIFは、動くものとして扱う", () => {
        expect(isAnimatedImage(bytes("GIF89a"), "image/gif")).toBe(true);
    });
    it("WebPは、ANIMの塊が有れば動く", () => {
        expect(isAnimatedImage(bytes("RIFF....WEBPVP8X........ANIM...."), "image/webp")).toBe(true);
        expect(isAnimatedImage(bytes("RIFF....WEBPVP8 ........"), "image/webp")).toBe(false);
    });
    it("PNGは、IDATより前にacTLが有れば動く", () => {
        expect(isAnimatedImage(bytes("\x89PNG....IHDR....acTL....IDAT"), "image/png")).toBe(true);
        expect(isAnimatedImage(bytes("\x89PNG....IHDR....IDAT....acTL"), "image/png")).toBe(false);
        expect(isAnimatedImage(bytes("\x89PNG....IHDR....IDAT"), "image/png")).toBe(false);
    });
    it("JPEGは、動かない", () => {
        expect(isAnimatedImage(bytes("anything"), "image/jpeg")).toBe(false);
    });
});
