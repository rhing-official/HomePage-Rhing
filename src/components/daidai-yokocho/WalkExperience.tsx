"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatPackPrice, getPackCover, type StickerPack } from "@/lib/stickerPacks";
import StickerPackCardActions from "@/components/StickerPackCardActions";
import LoadingImage from "@/components/LoadingImage";
import WalkFrames from "@/components/daidai-yokocho/WalkFrames";
import { DOLLY_FRAME_COUNT, DOLLY_FRAMES, productRange, SCENES, SHADE, type Scene, type Track } from "@/lib/walkTimeline";

function useTrack(progress: MotionValue<number>, [input, output]: Track) {
    return useTransform(progress, [...input], [...output]);
}

// 透明な間は、隠して、押せないようにする
function useVisibility(opacity: MotionValue<number>) {
    return useTransform(opacity, (v) => (v > 0.01 ? "visible" : "hidden"));
}

// 4辺を、内側へ4%ぼかす
const FEATHER = ["right", "bottom"].map((to) => `linear-gradient(to ${to}, transparent, #000 4%, #000 96%, transparent)`).join(", ");

function SceneLayer({ scene, progress }: { scene: Scene; progress: MotionValue<number> }) {
    const opacity = useTrack(progress, scene.opacity);
    const scale = useTrack(progress, scene.scale);
    const visibility = useVisibility(opacity);
    const frame = useTrack(progress, DOLLY_FRAMES);
    return (
        <motion.div className="absolute inset-0" style={{ opacity, scale, visibility, transformOrigin: scene.origin, ...(scene.feather && { maskImage: FEATHER, maskComposite: "intersect" }) }}>
            <Image
                src={`/yokocho-walk/${scene.image}.webp`}
                alt=""
                fill
                sizes="max(100vw, 178vh)"
                // 後の場面も、先に読み込む（透明な間は、遅延読み込みだと読まれず、切り替えで止まる）
                loading="eager"
                fetchPriority={scene.id === "dolly" ? "high" : "low"}
                className="object-cover"
            />
            {scene.id === "dolly" && <WalkFrames frame={frame} count={DOLLY_FRAME_COUNT} />}
        </motion.div>
    );
}

function Caption({ progress, track, children }: { progress: MotionValue<number>; track: Track; children: string }) {
    const opacity = useTrack(progress, track);
    const visibility = useVisibility(opacity);
    return (
        <motion.p style={{ opacity, visibility }} className="pointer-events-none absolute inset-x-0 bottom-24 flex justify-center px-6">
            <span className="rounded-full border border-glass-edge/80 bg-surface-container-lowest/85 px-6 py-3 text-center text-lg font-bold tracking-widest text-on-surface shadow-lg backdrop-blur-md">
                {children}
            </span>
        </motion.p>
    );
}

function Product({ pack, index, progress }: { pack: StickerPack; index: number; progress: MotionValue<number> }) {
    const t = useTranslations("stickerPackCard");
    const locale = useLocale();
    const cover = getPackCover(pack);
    const range = productRange(index);
    const opacity = useTransform(progress, range, [0, 1]);
    const scale = useTransform(progress, range, [0.55, 1]);
    const y = useTransform(progress, range, [80, 0]);
    const visibility = useVisibility(opacity);
    return (
        <motion.li style={{ opacity, scale, y, visibility }} className="relative w-[calc(50%-0.375rem)] min-w-0 landscape:w-[calc(33.333%-0.5rem)] md:landscape:w-[calc(33.333%-0.834rem)]">
            <Link
                href={`/daidai-yokocho/${pack.id}`}
                className="block overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-2xl shadow-black/30"
            >
                <div className="relative flex h-[clamp(4.5rem,17svh,12rem)] items-center justify-center">
                    {cover?.imageUrl && <LoadingImage src={cover.imageUrl} alt="" className="h-full w-full object-contain p-2" />}
                </div>
                <div className="px-3 pb-2">
                    <span className={`block text-sm font-bold ${pack.price === 0 ? "text-emerald-600 dark:text-emerald-400" : "embed-paid text-amber-600 dark:text-amber-400"}`}>
                        {formatPackPrice(pack.price, { free: t("free"), locale })}
                    </span>
                    <span className="block truncate text-sm font-bold text-on-surface">{pack.name}</span>
                </div>
            </Link>
            <StickerPackCardActions packId={pack.id} />
        </motion.li>
    );
}

export default function WalkExperience({ packs }: { packs: StickerPack[] }) {
    const t = useTranslations("yokochoWalk");
    const ref = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
    // 指やホイールの刻みを均す。遅れが目立たない程度の、弱い補間
    const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 40, mass: 0.3 });
    // 画面が固定されて進んだ距離。サイドバーを開いた間は sticky が効かないので、CSS（.walk-pin）がこの値で位置を保つ
    useMotionValueEvent(scrollYProgress, "change", (v) => {
        const section = ref.current;
        const pin = section?.firstElementChild as HTMLElement | null;
        if (section && pin) section.style.setProperty("--walk-stuck", `${v * (section.offsetHeight - pin.offsetHeight)}px`);
    });
    const shade = useTrack(progress, SHADE);
    const shadeVisibility = useVisibility(shade);

    return (
        <section ref={ref} className="relative h-[600svh]">
            <div className="walk-pin sticky top-0 h-svh overflow-hidden">
                {/* 画面を覆う16:9の舞台。はみ出た分は、切り取る */}
                <div className="absolute left-1/2 top-1/2 aspect-video w-[max(100%,177.78svh)] -translate-x-1/2 -translate-y-1/2" aria-hidden>
                    {SCENES.map((scene) => (
                        <SceneLayer key={scene.id} scene={scene} progress={progress} />
                    ))}
                </div>

                <Caption progress={progress} track={[[0, 0.1, 0.14], [1, 1, 0]]}>{t("alley")}</Caption>
                <Caption progress={progress} track={[[0.42, 0.45, 0.48, 0.51], [0, 1, 1, 0]]}>{t("noren")}</Caption>
                <Caption progress={progress} track={[[0.55, 0.59, 0.62, 0.66], [0, 1, 1, 0]]}>{t("interior")}</Caption>

                <motion.div style={{ opacity: shade, visibility: shadeVisibility }} className="absolute inset-0 bg-black/35 backdrop-blur-sm" />

                <motion.div style={{ visibility: shadeVisibility }} className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-4 pb-20 pt-20">
                    <motion.h2 style={{ opacity: shade }} className="text-xl font-bold tracking-widest text-white drop-shadow-md md:text-3xl">
                        {packs.length > 0 ? t("products") : t("empty")}
                    </motion.h2>
                    <ul className="flex w-full max-w-3xl flex-wrap justify-center gap-3 md:gap-5">
                        {packs.map((pack, index) => (
                            <Product key={pack.id} pack={pack} index={index} progress={progress} />
                        ))}
                    </ul>
                </motion.div>

                {/* 歩かなくても買えるように、一覧への入口は常に置く */}
                <Link
                    href="/daidai-yokocho"
                    className="absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-6 py-3 text-sm font-bold text-on-primary shadow-lg"
                >
                    {t("toList")}
                </Link>
            </div>
        </section>
    );
}
