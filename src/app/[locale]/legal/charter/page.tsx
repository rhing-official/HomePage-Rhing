import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { localizedMetadata } from "@/i18n/alternates";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "charter" });
    return { title: t("metaTitle"), description: t("metaDescription"), ...localizedMetadata(locale, "/legal/charter") };
}

// 条文は、辞書（charter.articles）に有る。itemsは、条文の中の箇条書き（一、二、…）。closingは、箇条書きの後に置く締めの文。
type Article = { title: string; content: string; items?: string[]; closing?: string };

export default async function CharterPage() {
    const t = await getTranslations("charter");
    const locale = await getLocale();
    const articles = t.raw("articles") as Article[];
    return (
        <div className="container mx-auto px-6 pb-32 max-w-4xl">
            {/* ページタイトル。ブロックは付けない（概要ページに揃える） */}
            <div className="mb-16 relative flex flex-col items-center justify-center text-center md:min-h-40 lg:min-h-48">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">CHARTER</h1>
                <p className="text-on-surface-subtle tracking-wider text-sm">{t("pageTitle")}</p>
            </div>

            {locale !== "ja" && (
                <p className="mb-10 text-sm text-on-surface-subtle leading-relaxed">{t("translationNote")}</p>
            )}

            {/* 条文リスト */}
            <div className="space-y-12">
                {articles.map((article, index) => (
                    /* 
                      🌟 修正ポイント2: 条文カードをガラスデザイン仕様に変更 
                      - 左の太い境界線（border-l-4 border-l-on-surface）の風格は維持しています。色は、ライトでは黒、ダークでは明るい色になる。
                      - bg-surface-container-lowest/40, backdrop-blur-md, border-glass-edge/80 (他3辺の境界線) を設定しています。
                      - ホバー時には、明るいガラス（hover:bg-surface-container-lowest/60）とほのかなブルーの影（hover:shadow-blue-300/10）へ滑らかに遷移します。
                    */
                    <section
                        key={index}
                        className="bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500"
                    >
                        {/* 🌟 区切り線をガラスの透過率に合うように微調整 */}
                        <h3 className="text-2xl font-black text-on-surface mb-6 tracking-wide border-b border-on-surface/10 pb-4">
                            {article.title}
                        </h3>
                        <p className="text-on-surface-variant leading-loose text-lg font-medium">
                            {article.content}
                        </p>
                        {article.items && (
                            <ul className="mt-4 space-y-3 text-on-surface-variant leading-loose text-lg font-medium">
                                {article.items.map((item) => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        )}
                        {article.closing && (
                            <p className="mt-4 text-on-surface-variant leading-loose text-lg font-medium">
                                {article.closing}
                            </p>
                        )}
                    </section>
                ))}
            </div>
        </div>
    );
}