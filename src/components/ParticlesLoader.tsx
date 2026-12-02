"use client";

import dynamic from "next/dynamic";

// 粒子の読み込みは、初期表示を遅らせないよう、ブラウザだけで行う（layout.tsxはサーバーコンポーネントなので、ここで包む）
const ParticlesBackground = dynamic(() => import("@/components/ParticlesBackground"), { ssr: false });

export default function ParticlesLoader() {
    return <ParticlesBackground />;
}
