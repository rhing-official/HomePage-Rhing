import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { localizedMetadata } from "@/i18n/alternates";
import { Link } from "@/i18n/navigation";
import { Download } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "creatorPolicy" });
    return { title: t("metaTitle"), description: t("metaDescription"), ...localizedMetadata(locale, "/legal/creator") };
}

// ロゴ素材を追加する場合は、public/downloads/logos/ にzipを置いて、ここに追記する
// page: サービス名をクリックしたときに開く、サービスの紹介ページ（無いものは文字のみ）
const logoKits: { name: string; href: string; page?: string }[] = [
    { name: "Rhing", href: "/downloads/logos/rhing.zip" },
    { name: "DaiDai", href: "/downloads/logos/daidai.zip", page: "/services/daidai" },
    { name: "dolce", href: "/downloads/logos/dolce.zip", page: "/services/dolce" },
];

export default async function CreatorPolicyPage() {
    const t = await getTranslations("creatorPolicy");
    const locale = await getLocale();
    return (
        <div className="container mx-auto px-6 pb-32 max-w-4xl">
            {/* ページタイトル。ブロックは付けない（概要ページに揃える） */}
            <div className="mb-16 relative flex flex-col items-center justify-center text-center md:min-h-40 lg:min-h-48">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">CREATOR POLICY</h1>
                <p className="text-on-surface-subtle tracking-wider text-sm">{t("pageTitle")}</p>
            </div>

            {locale !== "ja" && (
                <p className="mb-10 text-sm text-on-surface-subtle leading-relaxed">{t("translationNote")}</p>
            )}

            <article className="space-y-12">

                {/* ロゴとサービス名の利用 */}
                {/*
                  🌟 修正ポイント2: セクションカードをガラスデザインに変更
                  - bg-surface-container-lowest/40 (半透明), backdrop-blur-md, border-glass-edge/80
                */}
                <section className="bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500">
                    <h2 className="text-2xl font-black text-on-surface mb-8 tracking-wide border-b border-on-surface/10 pb-4">{t("useTitle")}</h2>
                    <p className="text-on-surface-variant leading-loose text-lg font-medium mb-10">
                        {t("useBody")}
                    </p>
                    {/* 使用例 */}
                    {/* 🌟 修正ポイント3: 使用例ボックスをグリーンカラーの半透明ガラス仕様に変更 */}
                    <div className="bg-green-500/10 backdrop-blur-sm p-6 rounded-xl border border-green-500/20">
                        <h4 className="font-bold text-green-950 dark:text-green-200 mb-4 flex items-center">
                            <span className="mr-2">○</span> {t("examplesTitle")}
                        </h4>
                        <ul className="list-disc pl-5 space-y-2 text-green-800 dark:text-green-200 text-sm">
                            {(t.raw("examples") as string[]).map((example) => (
                                <li key={example}>{example}</li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* 方針 */}
                <section className="bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500">
                    <h2 className="text-2xl font-black text-on-surface mb-6 tracking-wide border-b border-on-surface/10 pb-4">{t("policyTitle")}</h2>
                    <ul className="list-disc pl-6 space-y-4 text-on-surface-variant leading-relaxed text-lg font-medium">
                        {(t.raw("policy") as string[]).map((line) => (
                            <li key={line}>{line}</li>
                        ))}
                    </ul>
                </section>

                {/* ダウンロード */}
                <section className="bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500">
                    <h2 className="text-2xl font-black text-on-surface mb-8 tracking-wide border-b border-on-surface/10 pb-4">{t("downloadTitle")}</h2>
                    <p className="text-on-surface-variant leading-loose text-lg font-medium mb-8">
                        {t("downloadBody")}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                        {logoKits.map((kit) => (
                            <div key={kit.name} className="aspect-square flex flex-col bg-surface-container-lowest/90 border border-outline-variant rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
                                <div className="flex-1 flex items-center justify-center bg-primary-container/60">
                                    {kit.page ? (
                                        <Link href={kit.page} className="font-bold text-on-surface text-lg underline decoration-outline/50 underline-offset-4 hover:text-primary-text hover:decoration-primary transition-colors">
                                            {kit.name}
                                        </Link>
                                    ) : (
                                        <span className="font-bold text-on-surface text-lg">{kit.name}</span>
                                    )}
                                </div>
                                <div className="flex-1 flex items-center justify-center p-4 border-t border-outline-variant">
                                    <a
                                        href={kit.href}
                                        download
                                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 w-full rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface-variant font-bold text-sm shadow-sm hover:bg-primary-container/60 hover:text-primary-text hover:border-primary/30 transition-all duration-300"
                                    >
                                        <Download className="w-4 h-4" />
                                        {t("download")}
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

            </article>
        </div>
    );
}
