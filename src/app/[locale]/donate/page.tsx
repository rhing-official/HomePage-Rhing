import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import CtaCard from "@/components/ui/CtaCard";
import DonateMethods from "@/components/DonateMethods";

// 支払い機能の公開準備が整うまで検索に出さない
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "donate" });
    return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
}

export default async function DonatePage() {
    const t = await getTranslations("donate");
    const faqs = t.raw("faqs") as { q: string; a: string }[];
    return (
        <div className="container mx-auto px-6 pb-24 max-w-4xl">
            {/* ページタイトル */}
            <div className="mb-16 flex flex-col items-center justify-center text-center md:min-h-40 lg:min-h-48">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">DONATE</h1>
                <p className="text-on-surface-subtle tracking-wider text-sm">{t("pageTitle")}</p>
            </div>

            {/* 受付状況の案内 */}
            <div className="mb-16 text-center bg-surface-container-lowest/40 backdrop-blur-md border border-glass-edge/80 shadow-elevation-1 rounded-m3-xl p-8 md:p-10">
                <p className="text-on-surface font-bold tracking-wider mb-2">{t("statusTitle")}</p>
                <p className="text-on-surface-variant leading-relaxed text-sm">
                    {t("statusBody1")}<br className="hidden md:block" />
                    {t("statusBody2")}
                </p>
            </div>

            {/* 趣旨 */}
            <section className="mb-24">
                <h2 className="text-2xl font-bold mb-10 tracking-widest border-b border-outline-variant pb-4 text-on-surface">
                    SUPPORT
                    <span className="block text-sm text-on-surface-subtle font-normal mt-2 tracking-normal">{t("supportSub")}</span>
                </h2>
                <div className="bg-surface-container p-8 md:p-14 rounded-m3-lg">
                    <p className="text-on-surface-variant leading-loose text-lg">
                        {t("support1")}
                        {t("support2")}
                        {t("support3")}
                        {t("support4")}
                    </p>
                    {/* TODO: 具体的な使い道（サーバー費用など）は方針が決まり次第ここに追記する */}
                </div>
            </section>

            {/* お支払い方法 */}
            <section className="mb-24">
                <h2 className="text-2xl font-bold mb-10 tracking-widest border-b border-outline-variant pb-4 text-on-surface">
                    METHOD
                    <span className="block text-sm text-on-surface-subtle font-normal mt-2 tracking-normal">{t("methodSub")}</span>
                </h2>
                <DonateMethods />
            </section>

            {/* よくある質問 */}
            <section>
                <h2 className="text-2xl font-bold mb-10 tracking-widest border-b border-outline-variant pb-4 text-on-surface">
                    FAQ
                    <span className="block text-sm text-on-surface-subtle font-normal mt-2 tracking-normal">{t("faqSub")}</span>
                </h2>
                <dl className="divide-y divide-outline-variant border-b border-outline-variant">
                    {faqs.map((faq) => (
                        <div key={faq.q} className="py-8 px-4">
                            <dt className="font-bold text-on-surface tracking-wider mb-3">{faq.q}</dt>
                            <dd className="text-on-surface-variant leading-relaxed">{faq.a}</dd>
                        </div>
                    ))}
                </dl>
                <div className="mt-12 flex justify-center">
                    <CtaCard href="/contact?type=user" label="CONTACT" title={t("ctaTitle")} caption={t("ctaCaption")} />
                </div>
            </section>
        </div>
    );
}
