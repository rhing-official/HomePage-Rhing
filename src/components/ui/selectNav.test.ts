import { describe, expect, it } from "vitest";
import { nextActiveIndex } from "./selectNav";

describe("nextActiveIndex", () => {
    it("下と上で1つずつ動き、端で止まる", () => {
        expect(nextActiveIndex(0, "ArrowDown", 3)).toBe(1);
        expect(nextActiveIndex(2, "ArrowDown", 3)).toBe(2);
        expect(nextActiveIndex(1, "ArrowUp", 3)).toBe(0);
        expect(nextActiveIndex(0, "ArrowUp", 3)).toBe(0);
    });
    it("未選択からは、下は先頭、上は末尾へ入る", () => {
        expect(nextActiveIndex(-1, "ArrowDown", 3)).toBe(0);
        expect(nextActiveIndex(-1, "ArrowUp", 3)).toBe(2);
    });
    it("Home と End は両端へ。項目が無ければ -1", () => {
        expect(nextActiveIndex(1, "Home", 3)).toBe(0);
        expect(nextActiveIndex(1, "End", 3)).toBe(2);
        expect(nextActiveIndex(0, "ArrowDown", 0)).toBe(-1);
    });
});
