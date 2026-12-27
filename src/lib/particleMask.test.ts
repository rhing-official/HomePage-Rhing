import { describe, expect, it } from "vitest";
import { holeMask } from "./particleMask";

describe("holeMask", () => {
    it("全面から、カードの矩形を全て引く", () => {
        const mask = holeMask([
            { left: 10, top: 20, width: 100, height: 50 },
            { left: 30, top: 40, width: 60, height: 70 },
        ]);
        expect(mask.maskComposite).toBe("subtract, add, add");
        expect(mask.maskPosition).toBe("0 0, 10px 20px, 30px 40px");
        expect(mask.maskSize).toBe("100% 100%, 100px 50px, 60px 70px");
    });
});
