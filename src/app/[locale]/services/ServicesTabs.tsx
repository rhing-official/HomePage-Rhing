"use client";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

// 名前・キャッチコピー・説明・特徴は、辞書（servicesPage.items）に有る。ここは、言語に依らない値だけ
interface Service {
    id: string;
    category: string;
    link: string;
    bgColor: string;
    // 画像（public/ 以下のパス）。無いときは、仮のプレースホルダーを出す
    image?: string;
}

// サービス一覧のデータ
const appServices: Service[] = [
    {
        id: "daidai",
        category: "Messages",
        link: "/services/daidai",
        bgColor: "bg-outline/60",
        image: "/logos/daidai-d.png",
    },
    {
        id: "daidai-yokocho",
        category: "Store",
        link: "/services/daidai-yokocho",
        bgColor: "bg-outline-variant/60",
        image: "/logos/daidai-yokocho-d.png",
    },
    {
        id: "dolce",
        category: "Book Reader",
        link: "/services/dolce",
        bgColor: "bg-outline-variant/60",
        image: "/logos/dolce.png",
    }
];

const contractServices: Service[] = [
    {
        id: "contract-web",
        category: "Contract / Web",
        link: "/services/contract/web",
        bgColor: "bg-outline-variant/60",
        image: "/illustrations/website-setup.svg",
    },
    {
        id: "contract-app",
        category: "Contract / App",
        link: "/services/contract/app",
        bgColor: "bg-outline/60",
        image: "/illustrations/mobile-app.svg",
    },
];

type Tab = "app" | "contract";
const tabIds: Tab[] = ["app", "contract"];

export default function ServicesTabs() {
    const t = useTranslations("servicesPage");
    const locale = useLocale();
    const router = useRouter();
    const searchParams = useSearchParams();
    const tab: Tab = searchParams.get("tab") === "contract" ? "contract" : "app";
    const list = tab === "contract" ? contractServices : appServices;

    const select = (next: Tab) => {
        router.replace(next === "app" ? "/services" : `/services?tab=${next}`, { scroll: false });
    };

    return (
        <>
            <div className="flex justify-center mb-16 px-6">
                <div role="tablist" className="relative grid grid-cols-2 w-64 border-b border-outline-variant">
                    <motion.div
                        className="absolute bottom-0 left-0 h-0.5 w-1/2 bg-primary"
                        animate={{ x: tab === "app" ? 0 : "100%" }}
                        transition={{ type: "spring", stiffness: 500, damping: 35 }}
                    />
                    {tabIds.map((id) => (
                        <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={tab === id}
                            onClick={() => select(id)}
                            className={`relative z-10 pb-2 text-sm font-bold tracking-wide text-center transition-colors ${tab === id ? "text-on-surface" : "text-outline hover:text-on-surface-variant"}`}
                        >
                            {t(`tabs.${id}`)}
                        </button>
                    ))}
                </div>
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={tab}
                    initial={{ opacity: 0, filter: "blur(12px)" }}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, filter: "blur(12px)" }}
                    transition={{ duration: 0.4, ease: "easeInOut" }}
                >
            {/* 受託は、日本のお客様向けで、日本語のみ。他の言語のサイトでは、その旨を示し、一覧の文は日本語として扱う */}
            {tab === "contract" && locale !== "ja" && (
                <p className="mx-auto mb-12 max-w-2xl px-6 text-center text-sm text-on-surface-subtle leading-relaxed">{t("contractNote")}</p>
            )}

            {/* サービス一覧セクション */}
            <div className="flex flex-col gap-20" lang={tab === "contract" ? "ja" : undefined}>
                {list.map((service) => {
                    return (
                        <section
                            key={service.id}
                            className="container mx-auto px-6 max-w-5xl bg-surface-container-lowest/40 backdrop-blur-md border border-glass-edge/80 shadow-md shadow-outline-variant/30 rounded-m3-xl overflow-hidden p-8 md:p-12 lg:p-16"
                        >
                            {/*
                              🌟 修正ポイント:
                              `lg:flex-row-reverse` を固定値として指定します。
                              これにより、PC・タブレット横（lg以上）のときに、
                              HTMLの記述順に関わらず「文章（テキスト）が左、画像が右」で統一されます。
                            */}
                            <div className="flex flex-col lg:flex-row-reverse gap-12 lg:gap-16 items-center">

                                {/* 画像（モックアップ）エリア（PCでは右側に配置されます） */}
                                <Link
                                    href={service.link}
                                    className="w-full lg:w-1/2 aspect-[4/3] md:aspect-[16/9] lg:aspect-square relative group overflow-hidden rounded-m3-lg shadow-sm block"
                                >
                                    {service.image ? (
                                        <div className="absolute inset-0 w-full h-full bg-white transition-transform duration-700 group-hover:scale-105">
                                            <Image
                                                src={service.image}
                                                alt={t("imageAlt", { name: t(`items.${service.id}.name`) })}
                                                fill
                                                sizes="(min-width: 1024px) 40vw, 90vw"
                                                className="object-contain p-8 md:p-10"
                                            />
                                        </div>
                                    ) : (
                                        // ▼ 画像が用意できたら、サービスの image に public/ 以下のパスを入れる
                                        <div className={`absolute inset-0 w-full h-full ${service.bgColor} flex items-center justify-center transition-transform duration-700 group-hover:scale-105`}>
                                            <span className="text-outline font-bold tracking-widest text-xl border border-outline p-4 transition-colors group-hover:text-on-surface-variant group-hover:border-on-surface">
                                                {t(`items.${service.id}.name`)} Image
                                            </span>
                                        </div>
                                    )}
                                </Link>

                                {/* テキストエリア（PCでは左側に配置されます） */}
                                <div className="w-full lg:w-1/2 flex flex-col justify-center">
                                    <span className="text-xs font-bold tracking-widest text-on-surface-subtle mb-2 block">
                                        {service.category}
                                    </span>

                                    {/* キャッチコピー */}
                                    <p className="text-lg font-medium text-outline mb-2 tracking-widest">
                                        {t(`items.${service.id}.tagline`)}
                                    </p>

                                    <h2 className="text-4xl md:text-5xl font-bold text-on-surface mb-8 tracking-wider">
                                        {t(`items.${service.id}.name`)}
                                    </h2>

                                    <p className="text-on-surface-variant leading-relaxed text-base mb-8">
                                        {t(`items.${service.id}.description`)}
                                    </p>

                                    {/* 特徴リスト */}
                                    <ul className="space-y-3 mb-0">
                                        {(t.raw(`items.${service.id}.features`) as string[]).map((feature, i) => (
                                            <li key={i} className="flex items-center text-on-surface-variant font-medium">
                                                <span className="w-1.5 h-1.5 bg-on-surface rounded-full mr-3 block"></span>
                                                {feature}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                            </div>
                        </section>
                    );
                })}
            </div>
                </motion.div>
            </AnimatePresence>
        </>
    );
}
