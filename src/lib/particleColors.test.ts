import { describe, expect, it } from "vitest";
import { mixParticleColors, parseHexList, particleColorsToStore, pickCustomAccentsFromPreferences, PRESET_PARTICLE_COLORS } from "./particleColors";

describe("プリセット", () => {
    it("標準の9色", () => {
        expect(PRESET_PARTICLE_COLORS).toEqual(["FF0000", "0033FF", "1AAAAA", "88B04B", "E0457B", "B5479A", "0F7B9E", "7A5AF8", "A997CC"]);
    });
});

describe("parseHexList", () => {
    it("不正な値を除き、重複を除き、小文字の#付きにする", () => {
        expect(parseHexList("FF0000, 0033ff,zzzzzz,12345,#FF0000,A997CC")).toEqual(["#ff0000", "#0033ff", "#a997cc"]);
    });
    it("空・nullは空の配列", () => {
        expect(parseHexList("")).toEqual([]);
        expect(parseHexList(null)).toEqual([]);
        expect(parseHexList(undefined)).toEqual([]);
    });
});

describe("pickCustomAccentsFromPreferences", () => {
    it("ARGBからアルファを捨てて、登録した順に取る", () => {
        expect(pickCustomAccentsFromPreferences({ customAccentColorsArgb: [0xff112233, 0xcc445566] })).toEqual(["112233", "445566"]);
    });
    it("符号付きの整数でも読める", () => {
        expect(pickCustomAccentsFromPreferences({ customAccentColorsArgb: [-16777216 + 0x123456] })).toEqual(["123456"]);
    });
    it("最大5色", () => {
        const list = [1, 2, 3, 4, 5, 6, 7].map((n) => 0xff000000 + n);
        expect(pickCustomAccentsFromPreferences({ customAccentColorsArgb: list })).toHaveLength(5);
    });
    it("数値でない値は読み飛ばす。無ければ空", () => {
        expect(pickCustomAccentsFromPreferences({ customAccentColorsArgb: ["x", null, 0xff010203] })).toEqual(["010203"]);
        expect(pickCustomAccentsFromPreferences({})).toEqual([]);
        expect(pickCustomAccentsFromPreferences(undefined)).toEqual([]);
    });
});

describe("mixParticleColors", () => {
    it("プリセット、登録色、アクセントの順で、重複を除く", () => {
        const mixed = mixParticleColors(["112233", "ff0000"], "112233");
        expect(mixed.slice(0, 9)).toEqual(PRESET_PARTICLE_COLORS.map((c) => `#${c.toLowerCase()}`));
        expect(mixed.slice(9)).toEqual(["#112233"]);
    });
    it("アクセントが無ければ、プリセットと登録色だけ", () => {
        expect(mixParticleColors(["abcdef"], null)).toHaveLength(10);
    });
});

describe("particleColorsToStore", () => {
    it("登録色もアクセントも無ければ、色が取れないものとしてnull", () => {
        expect(particleColorsToStore([], null)).toBeNull();
    });
    it("どちらか有れば、混ぜた一覧", () => {
        expect(particleColorsToStore([], "ee7800")!.split(",")).toHaveLength(10);
        expect(particleColorsToStore(["abcdef"], null)!.split(",")).toHaveLength(10);
    });
});
