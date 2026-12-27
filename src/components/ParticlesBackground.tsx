"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import Particles, { ParticlesProvider } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";
import type { Container, ISourceOptions } from "@tsparticles/engine";
import { getParticleColorsSnapshot, notifyParticleColors, subscribeParticleColors } from "@/lib/particleColors";
import { particleOpacity, setParticleTheme } from "@/lib/particleTheme";

// 全ページの背景に敷く、粒子と線（network風）。マウスの近くで、線が伸びる。
// 画面に固定し、ページの中身の後ろ（z-index:-2）に置く。背景の水玉は、2026-12-02に外した。
// layout.tsx では、page-frame の中に置く。ドロワーを開くと、枠が画面全体を覆う不透明な面になるので、外に置くと隠れて消える。
// 動きを減らす設定（prefers-reduced-motion）は、見ない（2026-11-28、ユーザー指示。サイト内のアニメーションは、全て実行する）。
// 色は、ライトもダークも同じ。取れた時は、DaiDaiアプリの背景の粒子と同じ決め方（lib/particleColors.ts）で、点はプリセット・登録色・
// アクセントからランダム、線はアクセント。登録色が淡くても、補正はしない（粒子は装飾）。
// 色が取れない時（アカウントなし・未ログイン・設定なし）は、点はロゴの4色（緑・赤・橙・薄い緑）、線は薄い緑のグレー。
// ライトとダークで変えるのは不透明度だけ（lib/particleTheme.ts）。切り替えの時は、粒子を作り直さず、不透明度だけを差し替える。
//
// `<Particles options>`が変わると、@tsparticles/react はコンテナを破棄して作り直し、同じ id の粒子が古いものの破棄と重なって、
// 消えて止まる不具合が有った（下の host の説明）。そのため、`options`には初回の値を渡して変えない。
// 色が変わった時は、コンテナの`reset`で当てる。
// 妥協: 理想は、色が変わった時も、粒子の位置を保つこと。だが、tsParticles の公開APIに、既存の粒子の色だけを
// 置き換える手段が無いので、`reset`で、コンテナと canvas を保ったまま、粒子を作り直す。色が変わった瞬間に、粒子は再配置される。

const COLORS = ["#2ecc71", "#e74c3c", "#ee7800", "#7db29a"];
const LINK_COLOR = "#9fb8ad";

function subscribeDark(listener: () => void): () => void {
    const observer = new MutationObserver(listener);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
}

function getDark(): boolean {
    return document.documentElement.classList.contains("dark");
}

function buildOptions(dark: boolean, snapshot: string): ISourceOptions {
    const [dotsText, linkText] = snapshot.split("|");
    const dots = dotsText ? dotsText.split(",") : COLORS;
    const link = linkText || LINK_COLOR;
    const opacity = particleOpacity(dark);
    return {
        fpsLimit: 30,
        fullScreen: { enable: false },
        background: { color: "transparent" },
        detectRetina: true,
        particles: {
            number: { value: 60, density: { enable: true, height: 900, width: 900 } },
            // tsParticles v4では、点の色は、particles.colorではなく、paint.fill.colorで指定する
            paint: { fill: { enable: true, color: { value: dots } } },
            opacity: { value: opacity.dot },
            size: { value: { min: 1.5, max: 3 } },
            links: {
                enable: true,
                color: link,
                distance: 150,
                opacity: opacity.link,
                width: 1,
            },
            move: { enable: true, speed: 0.6, outModes: { default: "bounce" } },
        },
        interactivity: {
            detectsOn: "window",
            events: { onHover: { enable: true, mode: "grab" } },
            modes: { grab: { distance: 180, links: { opacity: opacity.grab, color: link } } },
        },
    };
}

function Particle() {
    const dark = useSyncExternalStore(subscribeDark, getDark, () => false);
    const colors = useSyncExternalStore(subscribeParticleColors, getParticleColorsSnapshot, () => "");
    // 初回の値で固定する。変えると、コンテナが作り直される
    const [initial] = useState(() => buildOptions(dark, colors));
    const container = useRef<Container | undefined>(undefined);
    const latest = useRef({ dark, colors });
    // 今のコンテナに当たっている値
    const applied = useRef({ dark, colors });
    const apply = useCallback(() => {
        const c = container.current;
        const next = latest.current;
        const prev = applied.current;
        if (!c) return;
        applied.current = next;
        if (next.colors !== prev.colors) void c.reset(buildOptions(next.dark, next.colors));
        else if (next.dark !== prev.dark) setParticleTheme(c, next.dark);
    }, []);

    // アプリとAccentSyncが、色を変えた後に呼ぶ（window.__rhingApplyAccent と同じ作り）
    useEffect(() => {
        window.__rhingApplyParticleColors = notifyParticleColors;
        return () => {
            if (window.__rhingApplyParticleColors === notifyParticleColors) delete window.__rhingApplyParticleColors;
        };
    }, []);

    // ライト・ダークと色の変化を、今のコンテナへ当てる
    useEffect(() => {
        latest.current = { dark, colors };
        apply();
    }, [dark, colors, apply]);

    // 読み込み前に変わっていた分は、読み込みの完了時に当てる
    const onLoaded = useCallback(async (c?: Container) => {
        if (!c) return;
        container.current = c;
        apply();
    }, [apply]);

    return (
        <ParticlesProvider init={loadSlim}>
            <Particles
                id="particles-bg"
                className="particles-bg embed-hide"
                options={initial}
                particlesLoaded={onLoaded}
                // inset: 0 にすると、傾きを解く瞬間に、基準が page-frame（文書の高さ）になり、1コマだけ、背景が文書の高さへ伸びる。
                // 粒子の再配置と巨大な描画が起きて、カクつく。大きさは、画面の単位で決める
                style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100dvh", zIndex: -2, pointerEvents: "none" }}
            />
        </ParticlesProvider>
    );
}

// 粒子は、言語を切り替えて、ページの枠（page-frame など）が作り直されても、作り直さない。
// 作り直すと、同じ id の粒子が、古いものの破棄と重なって、消えて止まる（2026-12-05、言語の切り替えで確認）。
// そのため、粒子の描画は、ページの木とは別の根（React root）に、1度だけ作り、その入れ物の要素を、
// 新しい枠の中へ付け替える。入れ物は、ページの木の外に保たれるので、粒子と canvas は、動き続ける。
let host: HTMLDivElement | null = null;

function ensureHost(): HTMLDivElement {
    if (!host) {
        host = document.createElement("div");
        host.dataset.particlesHost = "";
        createRoot(host).render(<Particle />);
    }
    return host;
}

export default function ParticlesBackground() {
    const slot = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const el = slot.current;
        if (!el) return;
        el.appendChild(ensureHost());
    }, []);
    return <div ref={slot} style={{ display: "contents" }} />;
}
