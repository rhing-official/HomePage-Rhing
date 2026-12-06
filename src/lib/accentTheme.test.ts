import { describe, expect, it } from "vitest";
import { accentVars, ACCENT_INIT_SCRIPT, ACCENT_VAR_NAMES, pickAccentFromPreferences } from "./accentTheme";
import { contrastRatio } from "./themePack/contrast";

const DARK_SURFACE = "#171613";
const SEEDS = ["2563eb", "ffffff", "000000", "f08567", "ffe066", "a997c6", "7d7d7d", "ff0000", "00ff00", "fce4ec", "0b132b"];

describe("accentVars", () => {
    it("不正な値はnullを返す", () => {
        expect(accentVars("", false)).toBeNull();
        expect(accentVars("12345", false)).toBeNull();
        expect(accentVars("gggggg", false)).toBeNull();
    });

    it("上書きする変数の名前が、全て揃う", () => {
        for (const dark of [false, true]) {
            expect(Object.keys(accentVars("2563eb", dark)!).sort()).toEqual([...ACCENT_VAR_NAMES].sort());
        }
    });

    it("`#`付きでも同じ結果になる", () => {
        expect(accentVars("#F08567", false)).toEqual(accentVars("f08567", false));
    });

    // 淡い色・暗い色・彩度の無い色が来ても、文字が読めなくならない
    for (const seed of SEEDS) {
        it(`${seed}: ライトは、白い文字が600の面で読め、主役の色も白の面で読める`, () => {
            const v = accentVars(seed, false)!;
            expect(contrastRatio("#ffffff", v["--color-blue-600"])).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(v["--color-on-primary"], v["--color-primary"])).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(v["--color-on-primary-container"], v["--color-primary-container"])).toBeGreaterThanOrEqual(4.5);
        });

        it(`${seed}: ダークは、400の文字と主役の色が暗い面で読め、主役の上の文字も読める`, () => {
            const v = accentVars(seed, true)!;
            expect(contrastRatio(v["--color-blue-400"], DARK_SURFACE)).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(v["--color-primary"], DARK_SURFACE)).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(v["--color-on-primary"], v["--color-primary"])).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(v["--color-on-primary-container"], v["--color-primary-container"])).toBeGreaterThanOrEqual(4.5);
        });
    }

    it("十分に濃い色は、そのまま使う", () => {
        expect(accentVars("2563eb", false)!["--color-blue-600"]).toBe("#2563eb");
    });

    // 描画前のスクリプトには、関数を文字列にして埋め込む。外の変数に頼っていないことを確かめる
    it("文字列にして取り出した関数でも、同じ結果になる", () => {
        const copy = new Function(`return ${accentVars.toString()}`)() as typeof accentVars;
        for (const seed of SEEDS) {
            expect(copy(seed, false)).toEqual(accentVars(seed, false));
            expect(copy(seed, true)).toEqual(accentVars(seed, true));
        }
        expect(ACCENT_INIT_SCRIPT).toContain("__rhingApplyAccent");
        expect(() => new Function(ACCENT_INIT_SCRIPT)).not.toThrow();
    });
});

describe("pickAccentFromPreferences", () => {
    it("今のUIスタイルの色を選ぶ。アルファは捨てる", () => {
        expect(pickAccentFromPreferences({ appUiStyle: "glass", accentColorsArgb: { glass: 0xcc112233, flat: 0xff445566 } })).toBe("112233");
    });
    it("スタイル別の値が無ければ、共通の色", () => {
        expect(pickAccentFromPreferences({ appUiStyle: "glass", accentColorsArgb: {}, accentColorArgb: 0xff445566 })).toBe("445566");
    });
    it("符号付きの整数でも読める", () => {
        expect(pickAccentFromPreferences({ accentColorArgb: -16777216 + 0x123456 })).toBe("123456");
    });
    it("設定が無ければnull", () => {
        expect(pickAccentFromPreferences(undefined)).toBeNull();
        expect(pickAccentFromPreferences({})).toBeNull();
    });
});
