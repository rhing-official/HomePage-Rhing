"use client";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";

interface Service {
    id: string;
    name: string;
    tagline: string;
    category: string;
    description: string;
    features: string[];
    link: string;
    bgColor: string;
    // 画像（public/ 以下のパス）。無いときは、仮のプレースホルダーを出す
    image?: string;
}

// サービス一覧のデータ
const appServices: Service[] = [
    {
        id: "daidai",
        name: "DaiDai",
        tagline: "整う、守る、私に馴染む。",
        category: "Messages",
        description: "プライバシーを守る、メッセージアプリ。広告なし、電話番号・メールアドレス不要で、あなたのデータを売却しません。家族や友人との語らいから、コミュニティでの交流まで、安心して繋がれる場所を提供します。",
        features: ["厳重なプライバシー保護", "広告なし", "電話番号・メアド不要", "Web・Android・iOS β版対応", "Windows,macOS,Linux対応予定"],
        link: "/services/daidai",
        bgColor: "bg-outline/60",
        image: "/logos/daidai.png",
    },
    {
        id: "daidai-yokocho",
        name: "daidai横丁",
        tagline: "ぺったんと意匠が集まる、小さな市場。",
        category: "Store",
        description: "DaiDaiで使えるぺったんと、DaiDaiの見た目を着せ替える意匠を、探して、入手出来るストア。当面は、無料のものを配布しています。クリエイターは、作ったぺったんを出品し、意匠を投稿出来ます。",
        features: ["DaiDaiで使えるぺったん", "見た目を着せ替える意匠", "当面は無料", "クリエイターが出品可能", "DaiDaiのアカウントで利用"],
        link: "/services/daidai-yokocho",
        bgColor: "bg-outline-variant/60",
        image: "/logos/daidai-yokocho.png",
    },
    {
        id: "dolce",
        name: "dolce",
        tagline: "本と、二人きり",
        category: "Book Reader",
        description: "カスタマイズが豊富で、複数プラットフォームを跨いで同じ使用感で使えます。現在はAndroid・Windows・Linuxで利用可能です。",
        features: ["CBZ,PDF,EPUBの読み込み", "設定のカスタマイズ", "ローカル完結", "Android,Linux,Windows対応", "iOS,macOS対応予定"],
        link: "/services/dolce",
        bgColor: "bg-outline-variant/60",
        image: "/logos/dolce.png",
    }
];

const contractServices: Service[] = [
    {
        id: "contract-web",
        name: "HP制作",
        tagline: "維持費はドメイン代だけ。",
        category: "Contract / Web",
        description: "WordPressを使わず、HTML・CSS・TypeScriptで一から作るホームページ制作を承ります。無料のホスティングを使う為、サーバー代は0円。維持費はドメイン代だけです。",
        features: ["フルスクラッチ実装", "サーバー代0円", "27,500円から", "機能を選ぶと見積もりが出ます"],
        link: "/services/contract/web",
        bgColor: "bg-outline-variant/60",
        image: "/illustrations/website-setup.svg",
    },
    {
        id: "contract-app",
        name: "アプリ制作",
        tagline: "範囲を決めた、定額で。",
        category: "Contract / App",
        description: "用途がはっきりした小さなアプリを、Flutterで制作します。WebとAndroidに対応でき、機能と画面を先に決めて、その範囲で定額にします。",
        features: ["Flutterで制作", "Web・Android対応", "100,000円〜", "機能を選ぶと見積もりが出ます"],
        link: "/services/contract/app",
        bgColor: "bg-outline/60",
        image: "/illustrations/mobile-app.svg",
    },
];

type Tab = "app" | "contract";
const tabs: { id: Tab; label: string }[] = [
    { id: "app", label: "アプリケーション" },
    { id: "contract", label: "受託" },
];

export default function ServicesTabs() {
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
                    {tabs.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            role="tab"
                            aria-selected={tab === t.id}
                            onClick={() => select(t.id)}
                            className={`relative z-10 pb-2 text-sm font-bold tracking-wide text-center transition-colors ${tab === t.id ? "text-on-surface" : "text-outline hover:text-on-surface-variant"}`}
                        >
                            {t.label}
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
            {/* サービス一覧セクション */}
            <div className="flex flex-col gap-20">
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
                                                alt={`${service.name}の画像`}
                                                fill
                                                sizes="(min-width: 1024px) 40vw, 90vw"
                                                className="object-contain p-8 md:p-10"
                                            />
                                        </div>
                                    ) : (
                                        // ▼ 画像が用意できたら、サービスの image に public/ 以下のパスを入れる
                                        <div className={`absolute inset-0 w-full h-full ${service.bgColor} flex items-center justify-center transition-transform duration-700 group-hover:scale-105`}>
                                            <span className="text-outline font-bold tracking-widest text-xl border border-outline p-4 transition-colors group-hover:text-on-surface-variant group-hover:border-on-surface">
                                                {service.name} Image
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
                                        {service.tagline}
                                    </p>

                                    <h2 className="text-4xl md:text-5xl font-bold text-on-surface mb-8 tracking-wider">
                                        {service.name}
                                    </h2>

                                    <p className="text-on-surface-variant leading-relaxed text-base mb-8">
                                        {service.description}
                                    </p>

                                    {/* 特徴リスト */}
                                    <ul className="space-y-3 mb-0">
                                        {service.features.map((feature, i) => (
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
