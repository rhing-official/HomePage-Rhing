"use client";

import CtaCard from "@/components/ui/CtaCard";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Illustration from "@/components/Illustration";

type TFn = ReturnType<typeof useTranslations>;

const exhibits = (t: TFn) => [
    {
        src: "/museum/night-alley.jpg",
        title: t("s001"),
        caption: t("s002"),
    },
    {
        src: "/museum/vintage-chairs.jpg",
        title: t("s003"),
        caption: t("s004"),
    },
    {
        src: "/museum/rose-and-monument.jpg",
        title: t("s005"),
        caption: t("s006"),
    },
    {
        src: "/museum/snow-town.jpg",
        title: t("s007"),
        caption: t("s008"),
    },
    {
        src: "/museum/berries-in-shade.jpg",
        title: t("s009"),
        caption: t("s010"),
    },
    {
        src: "/museum/leaves-in-dark.jpg",
        title: t("s011"),
        caption: t("s012"),
    },
];

export default function NotFound() {
    const t = useTranslations("notFoundPage");
    const [exhibit, setExhibit] = useState<{ src: string; title: string; caption: string } | null>(null);

    useEffect(() => {
        // Math.random()はサーバー/クライアントで結果が異なるため、マウント後にのみ選出してハイドレーション不一致を避ける
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setExhibit(exhibits(t)[Math.floor(Math.random() * exhibits(t).length)]);
    }, []);

    return (
        <div className="w-full pb-32">
            <div className="container mx-auto px-6 pt-32 pb-16 max-w-4xl">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1.2, ease: "easeOut" }}
                    className="mb-16 text-center"
                >
                    <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">404 MUSEUM</h1>
                    <p className="text-on-surface-subtle tracking-wider text-sm">{t("s013")}</p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1.2, ease: "easeOut", delay: 0.1 }}
                    className="mb-16 mx-auto w-fit max-w-full text-center bg-surface-container-lowest/40 backdrop-blur-md border border-glass-edge/80 shadow-md shadow-outline-variant/20 rounded-3xl p-8 md:p-10"
                >
                    <p className="text-on-surface-variant leading-relaxed">
                        {t("s014")}
                        <br />
                        {t("s015")}
                        <br />
                        {t("s016")}
                    </p>
                </motion.div>
            </div>

            <div className="container mx-auto px-6 max-w-4xl">
                <div className="flex flex-col lg:flex-row items-end justify-center gap-6 lg:gap-10">
                    {/* 左の人物イラスト（undraw.co "book-lover"） */}
                    <div className="hidden lg:block w-36 xl:w-44 shrink-0 pb-6">
                        <Illustration name="book-lover" className="w-full h-auto" />
                    </div>

                    {/* 展示物本体（ランダムで1点だけ表示） */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: exhibit ? 1 : 0, y: 0 }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="w-full max-w-md bg-surface-container-lowest/60 backdrop-blur-md border border-glass-edge/80 shadow-md shadow-outline-variant/30 rounded-2xl p-3 md:p-4"
                    >
                        {exhibit && (
                            <>
                                <div className="border border-outline-variant bg-surface-container-lowest p-2">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={exhibit.src} alt={exhibit.title} className="w-full h-72 object-cover" />
                                </div>
                                <div className="text-center mt-4 mb-1">
                                    <p className="text-sm font-bold text-on-surface tracking-wider">{exhibit.title}</p>
                                    <p className="text-xs text-outline mt-1 tracking-wide">{exhibit.caption}</p>
                                </div>
                            </>
                        )}
                    </motion.div>

                    {/* 右の人物イラスト（undraw.co "couple-photo"） */}
                    <div className="hidden lg:block w-36 xl:w-44 shrink-0 pb-6">
                        <Illustration name="couple-photo" className="w-full h-auto" />
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-6 max-w-4xl">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 1, ease: "easeOut", delay: 0.9 }}
                    className="pt-16 flex flex-col sm:flex-row justify-center gap-4"
                >
                    <CtaCard href="/" label="TOP" title={t("s017")} caption={t("s018")} />
                    <CtaCard href="/contact" label="CONTACT" title={t("s019")} caption={t("s020")} />
                </motion.div>
            </div>
        </div>
    );
}
