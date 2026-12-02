"use client";

import { useMemo, useSyncExternalStore } from "react";
import Particles, { ParticlesProvider } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";
import type { ISourceOptions } from "@tsparticles/engine";

// 全ページの背景に敷く、粒子と線（network風）。マウスの近くで、線が伸びる。
// 画面に固定し、水玉（globals.cssの.page-bleed-area、z-index:-1）の後ろに置く。
// 動きを減らす設定（prefers-reduced-motion）は、見ない（2026-11-28、ユーザー指示。サイト内のアニメーションは、全て実行する）。
// 色は、ダークでは水玉と同じ、ロゴの4色（緑・赤・橙・薄い緑）。ライトでは、点も線も、黒っぽい色（見えやすくする為）。

const COLORS = ["#2ecc71", "#e74c3c", "#ee7800", "#7db29a"];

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
            color: { value: dark ? COLORS : "#2b2f33" },
            opacity: { value: dark ? 0.55 : 0.6 },
            size: { value: { min: 1.5, max: 3 } },
            links: {
                enable: true,
                color: dark ? "#9fb8ad" : "#2b2f33",
                distance: 150,
                opacity: dark ? 0.28 : 0.35,
                width: 1,
            },
            move: { enable: true, speed: 0.6, outModes: { default: "bounce" } },
        },
        interactivity: {
            detectsOn: "window",
            events: { onHover: { enable: true, mode: "grab" } },
            modes: { grab: { distance: 180, links: { opacity: dark ? 0.6 : 0.7, color: dark ? "#9fb8ad" : "#2b2f33" } } },
        },
    };
}

export default function ParticlesBackground() {
    const dark = useSyncExternalStore(subscribeDark, getDark, () => false);
    const options = useMemo(() => buildOptions(dark), [dark]);

    return (
        <ParticlesProvider init={loadSlim}>
            <Particles
                id="particles-bg"
                className="particles-bg embed-hide"
                options={options}
                style={{ position: "fixed", inset: 0, zIndex: -2, pointerEvents: "none" }}
            />
        </ParticlesProvider>
    );
}
