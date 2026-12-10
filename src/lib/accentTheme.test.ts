import { describe, expect, it } from "vitest";
import { accentVars, ACCENT_INIT_SCRIPT, ACCENT_VAR_NAMES, pickAccentFromPreferences, pickOnAccentFromPreferences } from "./accentTheme";
import { contrastRatio } from "./themePack/contrast";

const DARK_SURFACE = "#171613";
const SEEDS = ["2563eb", "ee7800", "ffffff", "f8f8f8", "000000", "080808", "f08567", "ffe066", "a997c6", "7d7d7d", "ff0000", "00ff00", "fce4ec", "0b132b"];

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

    // 塗りはアクセントそのまま。文字は黒か白で、必ず読める
    for (const seed of SEEDS) {
        it(`${seed}: ライトは、塗りがアクセントそのままで、黒か白の文字が4.5:1以上、文字用の色が面で読める`, () => {
            const v = accentVars(seed, false)!;
            expect(v["--color-primary"]).toBe(`#${seed}`);
            expect(["#000000", "#ffffff"]).toContain(v["--color-on-primary"]);
            expect(contrastRatio(v["--color-on-primary"], v["--color-primary"])).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(v["--color-primary-text"], "#ffffff")).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(v["--color-on-primary-container"], v["--color-primary-container"])).toBeGreaterThanOrEqual(4.5);
        });

        it(`${seed}: ダークも、塗りがアクセントそのままで、黒か白の文字が4.5:1以上、文字用の色が暗い面で読める`, () => {
            const v = accentVars(seed, true)!;
            expect(v["--color-primary"]).toBe(`#${seed}`);
            expect(["#000000", "#ffffff"]).toContain(v["--color-on-primary"]);
            expect(contrastRatio(v["--color-on-primary"], v["--color-primary"])).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(v["--color-blue-400"], DARK_SURFACE)).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(v["--color-primary-text"], DARK_SURFACE)).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(v["--color-on-primary-container"], v["--color-primary-container"])).toBeGreaterThanOrEqual(4.5);
        });
    }

    it("文字は、黒と白のうち、塗りとの対比が大きい方", () => {
        for (const seed of SEEDS) {
            const v = accentVars(seed, false)!;
            const chosen = contrastRatio(v["--color-on-primary"], v["--color-primary"]);
            expect(chosen).toBeGreaterThanOrEqual(contrastRatio("#000000", v["--color-primary"]));
            expect(chosen).toBeGreaterThanOrEqual(contrastRatio("#ffffff", v["--color-primary"]));
        }
        // 橙は、白ではなく黒（白は約2.6:1）
        expect(accentVars("ee7800", false)!["--color-on-primary"]).toBe("#000000");
        expect(accentVars("2563eb", false)!["--color-on-primary"]).toBe("#ffffff");
        expect(accentVars("ffffff", true)!["--color-on-primary"]).toBe("#000000");
        expect(accentVars("000000", true)!["--color-on-primary"]).toBe("#ffffff");
    });

    it("影は、ライトではアクセントの色味をそのまま使う", () => {
        expect(accentVars("ee7800", false)!["--shadow-elevation-3"]).toContain("rgb(238 120 0 / 0.14)");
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

describe("アクセント上の文字色（本人の設定）", () => {
    it("選んだ色が有れば、黒白の自動判定より優先し、補正しない", () => {
        expect(accentVars("ee7800", false, "ffffff")!["--color-on-primary"]).toBe("#ffffff");
        expect(accentVars("ee7800", false, "#EFEFF1")!["--color-on-primary"]).toBe("#efeff1");
    });
    it("不正な値・無い時は、自動判定のまま", () => {
        expect(accentVars("ee7800", false, "zzz")!["--color-on-primary"]).toBe("#000000");
        expect(accentVars("ee7800", false, null)!["--color-on-primary"]).toBe("#000000");
    });
    it("設定から、ライト用,ダーク用を選ぶ", () => {
        const prefs = {
            darkVariant: "soft",
            appearanceColors: {
                light: { onAccent: { applied: 0xff112233 } },
                standard: { onAccent: { applied: 0xff000001 } },
                soft: { onAccent: { applied: 0xff445566 } },
            },
        };
        expect(pickOnAccentFromPreferences(prefs)).toBe("112233,445566");
    });
    it("新しい保存が無ければ、旧い保存を使う。どちらも無ければnull", () => {
        expect(pickOnAccentFromPreferences({ onAccentColorLightArgb: 0xff010203 })).toBe("010203,");
        expect(pickOnAccentFromPreferences({})).toBeNull();
        expect(pickOnAccentFromPreferences(null)).toBeNull();
    });
});
