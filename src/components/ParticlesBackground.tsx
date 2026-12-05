"use client";

import { useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import Particles, { ParticlesProvider } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";
import type { ISourceOptions } from "@tsparticles/engine";

// 全ページの背景に敷く、粒子と線（network風）。マウスの近くで、線が伸びる。
// 画面に固定し、ページの中身の後ろ（z-index:-2）に置く。背景の水玉は、2026-12-02に外した。
// layout.tsx では、page-frame の中に置く。ドロワーを開くと、枠が画面全体を覆う不透明な面になるので、外に置くと隠れて消える。
// 動きを減らす設定（prefers-reduced-motion）は、見ない（2026-11-28、ユーザー指示。サイト内のアニメーションは、全て実行する）。
// 色は、ライトもダークも同じで、点はロゴの4色（緑・赤・橙・薄い緑）、線は薄い緑のグレー。DaiDaiアプリの`background_particles.dart`と同じ見た目。
// 変えるのは不透明度だけで、ライトは、白い背景で見えるよう、ダークより上げている。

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

function buildOptions(dark: boolean): ISourceOptions {
    return {
        fpsLimit: 30,
        fullScreen: { enable: false },
        background: { color: "transparent" },
        detectRetina: true,
        particles: {
            number: { value: 60, density: { enable: true, height: 900, width: 900 } },
            // tsParticles v4では、点の色は、particles.colorではなく、paint.fill.colorで指定する
            paint: { fill: { enable: true, color: { value: COLORS } } },
            opacity: { value: dark ? 0.55 : 0.75 },
            size: { value: { min: 1.5, max: 3 } },
            links: {
                enable: true,
                color: LINK_COLOR,
                distance: 150,
                opacity: dark ? 0.28 : 0.6,
                width: 1,
            },
            move: { enable: true, speed: 0.6, outModes: { default: "bounce" } },
        },
        interactivity: {
            detectsOn: "window",
            events: { onHover: { enable: true, mode: "grab" } },
            modes: { grab: { distance: 180, links: { opacity: dark ? 0.6 : 0.85, color: LINK_COLOR } } },
        },
    };
}

function Particle() {
    const dark = useSyncExternalStore(subscribeDark, getDark, () => false);
    const options = useMemo(() => buildOptions(dark), [dark]);

    return (
        <ParticlesProvider init={loadSlim}>
            <Particles
                id="particles-bg"
                className="particles-bg embed-hide"
                options={options}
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
