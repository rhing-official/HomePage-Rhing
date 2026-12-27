// ライトとダークの切り替えの間は、背景の粒子が本文と別の層になり、カードの backdrop-filter が粒子に効かず、カードが透けて見える。
// 層の中にぼかしの面を置いても効かないので、その間だけ、カードの下の粒子を切り抜く。普段も、カードの下の粒子は、ぼけてほぼ見えない

// この要素より上に、backdrop-filter の届く範囲を区切る祖先が有ると、普段から後ろの粒子はぼけない。そこには面を置かない
function isCutOff(element: Element): boolean {
    for (let n = element.parentElement; n && n !== document.body; n = n.parentElement) {
        const s = getComputedStyle(n);
        if ([s.filter, s.backdropFilter, s.maskImage, s.clipPath].some((v) => v && v !== "none") || (s.opacity !== "" && Number(s.opacity) < 1)) return true;
    }
    return false;
}

/** 全面から、矩形を引いた形のマスク。矩形が重なっても、引いた形になる */
export function holeMask(rects: Pick<DOMRect, "left" | "top" | "width" | "height">[]) {
    const each = <T,>(first: T, rest: (r: (typeof rects)[number]) => T) => [first, ...rects.map(rest)].join(", ");
    return {
        maskImage: each("linear-gradient(#000, #000)", () => "linear-gradient(#000, #000)"),
        maskComposite: each("subtract", () => "add"),
        maskPosition: each("0 0", (r) => `${r.left}px ${r.top}px`),
        maskSize: each("100% 100%", (r) => `${r.width}px ${r.height}px`),
        maskRepeat: "no-repeat",
    };
}

/** 切り抜きを掛け、外す関数を返す */
export function hideParticlesUnderCards(): () => void {
    const layer = document.querySelector<HTMLElement>(".particles-bg");
    if (!layer) return () => {};
    const rects: DOMRect[] = [];
    for (const element of document.querySelectorAll('[class*="backdrop-blur"]')) {
        const filter = getComputedStyle(element).backdropFilter;
        if (!filter || filter === "none") continue;
        const r = element.getBoundingClientRect();
        if (r.width === 0 || r.bottom <= 0 || r.top >= window.innerHeight || r.right <= 0 || r.left >= window.innerWidth || isCutOff(element)) continue;
        rects.push(r);
    }
    if (rects.length === 0) return () => {};
    const mask = holeMask(rects);
    Object.assign(layer.style, mask);
    return () => Object.keys(mask).forEach((k) => (layer.style[k as keyof typeof mask] = ""));
}
