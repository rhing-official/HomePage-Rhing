// DaiDaiのアクセントカラーで、横丁・ホームページの青を置き換える（2026-12-06）。
//
// 色の決め方（優先順位）:
//   1. アプリ内の横丁（?embed=1&accent=RRGGBB）: アプリが、今の色を渡す。ログイン不要
//   2. DaiDaiにログイン中: 本人の設定（users/{uid}.preferences）の今のUIスタイルの色。AccentSyncが読んで、端末に覚える
//   3. どちらも無い（アカウントなし・未ログイン・設定なし）: 今の青のまま（何も上書きしない）
//
// Tailwind v4の色はCSS変数（--color-blue-50〜950）。`<html>`の`style`で上書きすれば、`blue-*`を使う全ての箇所が、
// コードを変えずに置き換わる。--color-primary系（Material風のトークン）も同じ色で上書きする。
// 見え方の保証: 白い文字（bg-blue-600 text-white）が読める濃さ（4.5:1）まで、600を暗くする。
// 淡い色が来ても、文字が読めなくならない。ダークの背景に載る文字用の400は、逆に明るくする。

/** 上書きするCSS変数の名前（解除する時に、全て消す） */
export const ACCENT_VAR_NAMES = [
    "--color-blue-50",
    "--color-blue-100",
    "--color-blue-200",
    "--color-blue-300",
    "--color-blue-400",
    "--color-blue-500",
    "--color-blue-600",
    "--color-blue-700",
    "--color-blue-800",
    "--color-blue-900",
    "--color-blue-950",
    "--color-primary",
    "--color-on-primary",
    "--color-primary-container",
    "--color-on-primary-container",
    "--shadow-elevation-3",
];

export const ACCENT_STORAGE_KEY = "rhing-accent";

/**
 * 6桁のHEX（`#`は有っても無くてもよい）から、上書きするCSS変数を作る。不正な値はnull。
 * この関数は、描画前のスクリプト（ACCENT_INIT_SCRIPT）へ、そのまま文字列で埋め込む。
 * そのため、外の変数・importを使わず、構文も古い書き方にとどめる（テストが、文字列に直した版も確かめる）。
 */
export function accentVars(input: string, dark: boolean): Record<string, string> | null {
    const m = /^#?([0-9a-fA-F]{6})$/.exec(input);
    if (!m) return null;
    const hex = m[1];
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);

    function lum(rr: number, gg: number, bb: number): number {
        const c = [rr, gg, bb].map(function (v) {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    }
    function ratio(l1: number, l2: number): number {
        const hi = Math.max(l1, l2);
        const lo = Math.min(l1, l2);
        return (hi + 0.05) / (lo + 0.05);
    }
    function toHsl(rr: number, gg: number, bb: number): number[] {
        const rn = rr / 255;
        const gn = gg / 255;
        const bn = bb / 255;
        const max = Math.max(rn, gn, bn);
        const min = Math.min(rn, gn, bn);
        const l = (max + min) / 2;
        const d = max - min;
        let h = 0;
        let s = 0;
        if (d !== 0) {
            s = d / (1 - Math.abs(2 * l - 1));
            if (max === rn) h = ((gn - bn) / d + 6) % 6;
            else if (max === gn) h = (bn - rn) / d + 2;
            else h = (rn - gn) / d + 4;
            h *= 60;
        }
        return [h, s, l * 100];
    }
    function fromHsl(h: number, s: number, lPercent: number): number[] {
        const l = Math.max(0, Math.min(100, lPercent)) / 100;
        const c = (1 - Math.abs(2 * l - 1)) * s;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const mm = l - c / 2;
        let rgb: number[];
        if (h < 60) rgb = [c, x, 0];
        else if (h < 120) rgb = [x, c, 0];
        else if (h < 180) rgb = [0, c, x];
        else if (h < 240) rgb = [0, x, c];
        else if (h < 300) rgb = [x, 0, c];
        else rgb = [c, 0, x];
        return [Math.round((rgb[0] + mm) * 255), Math.round((rgb[1] + mm) * 255), Math.round((rgb[2] + mm) * 255)];
    }
    function lumOf(rgb: number[]): number {
        return lum(rgb[0], rgb[1], rgb[2]);
    }
    function css(rgb: number[]): string {
        return (
            "#" +
            rgb
                .map(function (v) {
                    const t = Math.max(0, Math.min(255, v)).toString(16);
                    return t.length < 2 ? "0" + t : t;
                })
                .join("")
        );
    }

    const hsl = toHsl(r, g, b);
    const h0 = hsl[0];
    const s0 = hsl[1];
    const l0 = hsl[2];
    const WHITE = 1;
    const DARK_SURFACE = lum(0x17, 0x16, 0x13);

    // 600: 白い文字が読める（4.5:1）濃さまで、暗くする。元の色が十分濃ければ、そのまま。
    let l600 = l0;
    while (l600 > 0 && ratio(WHITE, lumOf(fromHsl(h0, s0, l600))) < 4.5) l600 -= 1;
    // 400: ダークの背景の上の文字が読める（4.5:1）明るさまで、明るくする。
    let l400 = Math.max(l600 + 12, 40);
    while (l400 < 95 && ratio(lumOf(fromHsl(h0, s0, l400)), DARK_SURFACE) < 4.5) l400 += 1;
    // 淡い色用の段: 彩度を少し落として、背景になじませる。
    const sTint = s0 * 0.85;
    const c = {
        50: fromHsl(h0, sTint, 96),
        100: fromHsl(h0, sTint, 92),
        200: fromHsl(h0, sTint, 84),
        300: fromHsl(h0, s0, Math.max(l400 + 12, 74)),
        400: fromHsl(h0, s0, l400),
        500: fromHsl(h0, s0, (l600 + l400) / 2),
        600: fromHsl(h0, s0, l600),
        700: fromHsl(h0, s0, l600 * 0.85),
        800: fromHsl(h0, s0, l600 * 0.7),
        900: fromHsl(h0, s0, l600 * 0.55),
        950: fromHsl(h0, s0, Math.min(l600 * 0.35, 14)),
    } as Record<number, number[]>;

    const out: Record<string, string> = {};
    const keys = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
    for (let i = 0; i < keys.length; i++) {
        out["--color-blue-" + keys[i]] = css(c[keys[i]]);
    }
    if (dark) {
        // ダーク: 暗い面の上で読める明るい色を主役にし、その上の文字は暗い色。
        out["--color-primary"] = css(c[300]);
        out["--color-on-primary"] = css(c[950]);
        out["--color-primary-container"] = css(c[900]);
        out["--color-on-primary-container"] = css(c[100]);
        out["--shadow-elevation-3"] = "0 12px 24px -6px rgb(0 0 0 / 0.55), 0 4px 8px -4px rgb(0 0 0 / 0.45)";
    } else {
        out["--color-primary"] = css(c[600]);
        out["--color-on-primary"] = "#ffffff";
        out["--color-primary-container"] = css(c[100]);
        out["--color-on-primary-container"] = css(c[900]);
        const rgb600 = c[600];
        out["--shadow-elevation-3"] =
            "0 12px 24px -6px rgb(" + rgb600[0] + " " + rgb600[1] + " " + rgb600[2] + " / 0.14), 0 4px 8px -4px rgb(17 24 39 / 0.08)";
    }
    return out;
}

/**
 * 描画の前に、覚えてある色（アプリ内ならURLで渡された色、そうでなければ、ログイン中の本人の色）を当てる。
 * `window.__rhingApplyAccent()`としても残し、ログイン状態が変わった時（AccentSync）と、ライト・ダークが
 * 切り替わった時に、呼び直す。EMBED_INIT_SCRIPTの後に置く。
 */
export const ACCENT_INIT_SCRIPT = `(function(){try{
let accentVars=${accentVars.toString()};
let NAMES=${JSON.stringify(ACCENT_VAR_NAMES)};
function seed(){
let e=document.documentElement;
if(e.dataset.embed==="1"){return window.sessionStorage.getItem("rhing-embed-accent");}
return window.localStorage.getItem("${ACCENT_STORAGE_KEY}");
}
function apply(){
let e=document.documentElement;
let vars=null;
try{var s=seed();if(s)vars=accentVars(s,e.classList.contains("dark"));}catch(_){}
for(var i=0;i<NAMES.length;i++){
if(vars&&vars[NAMES[i]])e.style.setProperty(NAMES[i],vars[NAMES[i]]);else e.style.removeProperty(NAMES[i]);
}
}
window.__rhingApplyAccent=apply;
apply();
new MutationObserver(apply).observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
}catch(_){}})()`;

/** ログイン中の本人の設定（users/{uid}.preferences）から、今のUIスタイルのアクセントカラー（RRGGBB）を選ぶ */
export function pickAccentFromPreferences(prefs: unknown): string | null {
    if (!prefs || typeof prefs !== "object") return null;
    const p = prefs as { appUiStyle?: unknown; accentColorsArgb?: unknown; accentColorArgb?: unknown };
    let argb: unknown = null;
    if (p.accentColorsArgb && typeof p.accentColorsArgb === "object" && typeof p.appUiStyle === "string") {
        argb = (p.accentColorsArgb as Record<string, unknown>)[p.appUiStyle];
    }
    if (typeof argb !== "number") argb = p.accentColorArgb;
    if (typeof argb !== "number" || !Number.isFinite(argb)) return null;
    // アルファは捨てる。Firestoreの整数は、符号付きの場合が有る為、下位24ビットだけ取る。
    const rgb = (argb >>> 0) & 0xffffff;
    return rgb.toString(16).padStart(6, "0");
}
