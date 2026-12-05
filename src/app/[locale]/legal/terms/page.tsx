import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { localizedMetadata } from "@/i18n/alternates";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "terms" });
    return { title: t("metaTitle"), description: t("metaDescription"), ...localizedMetadata(locale, "/legal/terms") };
}

// 条文は、辞書（terms.items）に有る。itemsは、条文の中の箇条書き。
type Item = { title: string; content: string; items?: string[]; closing?: string };

export default async function TermsPage() {
    const t = await getTranslations("terms");
    const locale = await getLocale();
    const terms = t.raw("items") as Item[];
    return (
        <div className="container mx-auto px-6 pb-32 max-w-4xl">
            {/* ページタイトル。ブロックは付けない（概要ページに揃える） */}
            <div className="mb-16 relative flex flex-col items-center justify-center text-center md:min-h-40 lg:min-h-48">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">TERMS OF SERVICE</h1>
                <p className="text-on-surface-subtle tracking-wider text-sm">{t("pageTitle")}</p>
            </div>

            {locale !== "ja" && (
                <p className="mb-10 text-sm text-on-surface-subtle leading-relaxed">{t("translationNote")}</p>
            )}

            {/* 条文リスト */}
            <div className="space-y-12">
                {terms.map((term, index) => (
                    /* 
                      🌟 修正ポイント2: 条文カードをガラスデザイン仕様に変更 
                      - 左の太い境界線（border-l-4 border-l-on-surface）は維持しています。色は、ライトでは黒、ダークでは明るい色になる。
                      - bg-surface-container-lowest/40 (半透明), backdrop-blur-md, border-glass-edge/80 (他3辺の境界線) を設定しています。
                      - ホバー時には、明るいガラス（hover:bg-surface-container-lowest/60）とほのかなブルーの影（hover:shadow-blue-300/10）へ滑らかに遷移します。
                    */
                    <section
                        key={index}
                        className="bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-10 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500"
                    >
                        {/* 🌟 区切り線をガラスの透過率に合うように微調整 */}
                        <h3 className="text-xl font-bold text-on-surface mb-6 tracking-wide border-b border-on-surface/10 pb-4">
                            {term.title}
                        </h3>
                        <p className="text-on-surface-variant leading-relaxed text-lg font-medium">
                            {term.content}
                        </p>
                        {term.items && (
                            <ol className="list-decimal pl-6 mt-4 space-y-2 text-on-surface-variant leading-relaxed text-lg font-medium">
                                {term.items.map((item, i) => (
                                    <li key={i}>{item}</li>
                                ))}
                            </ol>
                        )}
                    </section>
                ))}
            </div>
        </div>
    );
}