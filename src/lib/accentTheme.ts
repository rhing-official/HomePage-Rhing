// DaiDaiのアクセントカラーで、横丁・ホームページの青を置き換える（2026-12-06）。
//
// 色の決め方（優先順位）:
//   1. アプリ内の横丁（?embed=1&accent=RRGGBB）: アプリが、今の色を渡す。ログイン不要
//   2. DaiDaiにログイン中: 本人の設定（users/{uid}.preferences）の今のUIスタイルの色。AccentSyncが読んで、端末に覚える
//   3. どちらも無い（アカウントなし・未ログイン・設定なし）: 今の青のまま（何も上書きしない）
//
// Tailwind v4の色はCSS変数（--color-blue-50〜950）。`<html>`の`style`で上書きすれば、`blue-*`を使う全ての箇所が、
// コードを変えずに置き換わる。--color-primary系（Material風のトークン）も同じ色で上書きする。
// 塗り（--color-primary）は、アクセントそのまま。明るさは変えない。
// 塗りの上の文字（--color-on-primary）は、本人がアプリの設定で選んだ「アクセント上の文字色」。選んでいなければ、
// 黒と白のうち、塗りとの対比が大きい方（どの色でも4.5:1以上になる）。選んだ色は、アプリと同じく、補正しない。
// アクセントそのものは、文字には使わない。リンクや枠付きボタンの文字は、--color-primary-textで、面に対して
// 読める明るさ（4.5:1）まで調整した色にする。blue-600は、同じく文字用に暗くし、blue-400は、ダークの文字用に明るくする。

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
    "--color-primary-text",
    "--color-on-primary",
    "--color-primary-container",
    "--color-on-primary-container",
    "--shadow-elevation-3",
];

export const ACCENT_STORAGE_KEY = "rhing-accent";
/** ログイン中の本人の、アクセント上の文字色。`ライト用,ダーク用`（選んでいない方は空）の形で覚える */
export const ON_ACCENT_STORAGE_KEY = "rhing-on-accent";
/** アプリ内の横丁の、アクセント上の文字色（今の明るさの分だけ。アプリが渡す） */
export const EMBED_ON_ACCENT_STORAGE_KEY = "rhing-embed-onaccent";

/**
 * 6桁のHEX（`#`は有っても無くてもよい）から、上書きするCSS変数を作る。不正な値はnull。
 * この関数は、描画前のスクリプト（ACCENT_INIT_SCRIPT）へ、そのまま文字列で埋め込む。
 * そのため、外の変数・importを使わず、構文も古い書き方にとどめる（テストが、文字列に直した版も確かめる）。
 */
export function accentVars(input: string, dark: boolean, onAccentInput?: string | null): Record<string, string> | null {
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

    // 600: 明るい面の上の文字が読める（4.5:1、白との比）濃さまで、暗くする。元の色が十分濃ければ、そのまま。
    // 塗りには使わない（塗りはアクセントそのもの）。文字用と、淡い色調の元になる。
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
    // 塗りは、アクセントそのまま。その上の文字は、黒と白のうち、対比が大きい方。
    const accentRgb = [r, g, b];
    const accentLum = lum(r, g, b);
    const onPrimary = ratio(WHITE, accentLum) >= ratio(0, accentLum) ? "#ffffff" : "#000000";
    out["--color-primary"] = css(accentRgb);
    // 本人がアプリの設定で選んだ「アクセント上の文字色」が有れば、それをそのまま使う（読みやすさの補正はしない。アプリと同じ）。
    const om = onAccentInput ? /^#?([0-9a-fA-F]{6})$/.exec(onAccentInput) : null;
    out["--color-on-primary"] = om ? "#" + om[1].toLowerCase() : onPrimary;
    if (dark) {
        // ダーク: 文字用の色は、暗い面の上で読める明るい色。淡い面は、暗い色調。
        out["--color-primary-text"] = css(c[300]);
        out["--color-primary-container"] = css(c[900]);
        out["--color-on-primary-container"] = css(c[100]);
        out["--shadow-elevation-3"] = "0 12px 24px -6px rgb(0 0 0 / 0.55), 0 4px 8px -4px rgb(0 0 0 / 0.45)";
    } else {
        out["--color-primary-text"] = css(c[600]);
        out["--color-primary-container"] = css(c[100]);
        out["--color-on-primary-container"] = css(c[900]);
        out["--shadow-elevation-3"] = "0 12px 24px -6px rgb(" + r + " " + g + " " + b + " / 0.14), 0 4px 8px -4px rgb(17 24 39 / 0.08)";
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
function onSeed(dark){
let e=document.documentElement;
if(e.dataset.embed==="1"){return window.sessionStorage.getItem("${EMBED_ON_ACCENT_STORAGE_KEY}");}
let v=window.localStorage.getItem("${ON_ACCENT_STORAGE_KEY}");
if(!v)return null;
let parts=v.split(",");
return parts[dark?1:0]||null;
}
function apply(){
let e=document.documentElement;
let vars=null;
try{var s=seed();var dk=e.classList.contains("dark");if(s)vars=accentVars(s,dk,onSeed(dk));}catch(_){}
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

/**
 * ログイン中の本人の設定から、アクセント上の文字色（`ライト用,ダーク用`）を作る。
 * 色は`appearanceColors.<外観>.onAccent.applied`（外観は、ライトと、ダークの種類ごと）。ダークの種類は`darkVariant`
 * （standard・soft・black、既定はstandard）。旧い保存（`onAccentColorLightArgb`・`onAccentColorDarkArgb`）は、
 * 新しい保存が無い時だけ使う。どちらも選んでいなければnull。
 */
export function pickOnAccentFromPreferences(prefs: unknown): string | null {
    if (!prefs || typeof prefs !== "object") return null;
    const p = prefs as {
        darkVariant?: unknown;
        appearanceColors?: unknown;
        onAccentColorLightArgb?: unknown;
        onAccentColorDarkArgb?: unknown;
    };
    const toHex = (argb: unknown): string => {
        if (typeof argb !== "number" || !Number.isFinite(argb)) return "";
        return ((argb >>> 0) & 0xffffff).toString(16).padStart(6, "0");
    };
    const applied = (slot: string): unknown => {
        const ac = p.appearanceColors;
        if (!ac || typeof ac !== "object") return null;
        const s = (ac as Record<string, unknown>)[slot];
        if (!s || typeof s !== "object") return null;
        const k = (s as Record<string, unknown>).onAccent;
        if (!k || typeof k !== "object") return null;
        return (k as Record<string, unknown>).applied;
    };
    const variant = p.darkVariant === "soft" || p.darkVariant === "black" ? p.darkVariant : "standard";
    const light = toHex(applied("light")) || toHex(p.onAccentColorLightArgb);
    const dark = toHex(applied(variant)) || toHex(p.onAccentColorDarkArgb);
    if (!light && !dark) return null;
    return light + "," + dark;
}
