import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { localizedMetadata } from "@/i18n/alternates";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "childSafety" });
    return { title: t("metaTitle"), description: t("metaDescription"), ...localizedMetadata(locale, "/legal/child-safety") };
}

const cardClass =
    "bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500";

const headingClass = "text-2xl font-black text-on-surface mb-8 tracking-wide border-b border-on-surface/10 pb-4";

const listClass = "list-disc pl-6 space-y-3 leading-loose text-lg text-on-surface-variant";

// 通報の窓口は、お問い合わせフォームの種別「子どもの安全に関する通報」。種別の値は、日本語のまま（送信先が日本語を前提とする為）
const REPORT_FORM_HREF = "/contact?type=user&category=" + encodeURIComponent("子どもの安全に関する通報");

export default async function ChildSafetyPage() {
    const t = await getTranslations("childSafety");
    const locale = await getLocale();
    const reasons = t.raw("reasons") as string[];
    const link = {
        terms: (chunks: React.ReactNode) => (
            <Link href="/legal/terms" className="underline hover:text-on-surface">{chunks}</Link>
        ),
        form: (chunks: React.ReactNode) => (
            <Link href={REPORT_FORM_HREF} className="underline hover:text-on-surface">{chunks}</Link>
        ),
    };

    return (
        <div className="container mx-auto px-6 pb-32 max-w-4xl">
            <div className="mb-16 relative flex flex-col items-center justify-center text-center md:min-h-40 lg:min-h-48">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">CHILD SAFETY</h1>
                <p className="text-on-surface-subtle tracking-wider text-sm">{t("pageTitle")}</p>
            </div>

            <div className="space-y-16">
                {/* 基本方針 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>{t("policyTitle")}</h2>
                    <ul className={listClass}>
                        <li>{t("policy")}</li>
                    </ul>
                </section>

                {/* アプリ内の通報 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>{t("reportingTitle")}</h2>
                    <ul className={listClass}>
                        <li>{t("reporting1")}</li>
                        <li>{t("reporting2")}</li>
                    </ul>
                    <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-on-surface-variant">
                        {reasons.map((reason) => (
                            <li key={reason} className="bg-surface-container-lowest/50 border border-glass-edge/40 p-3 rounded-lg">
                                {reason}
                            </li>
                        ))}
                    </ul>
                </section>

                {/* 運営の対応 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>{t("responseTitle")}</h2>
                    <ul className={listClass}>
                        <li>{t("response1")}</li>
                        <li>{t("response2")}</li>
                    </ul>
                </section>

                {/* 友達の承認とブロック */}
                <section className={cardClass}>
                    <h2 className={headingClass}>{t("friendsTitle")}</h2>
                    <ul className={listClass}>
                        <li>{t("friends1")}</li>
                        <li>{t("friends2")}</li>
                    </ul>
                </section>

                {/* 監視の範囲 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>{t("monitoringTitle")}</h2>
                    <ul className={listClass}>
                        <li>{t("monitoring1")}</li>
                        <li>{t("monitoring2")}</li>
                    </ul>
                </section>

                {/* 年齢 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>{t("ageTitle")}</h2>
                    <ul className={listClass}>
                        <li>{t.rich("age", link)}</li>
                    </ul>
                </section>

                {/* 当局への報告 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>{t("authoritiesTitle")}</h2>
                    <ul className={listClass}>
                        <li>{t("authorities")}</li>
                    </ul>
                </section>

                {/* 連絡先 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>{t("contactTitle")}</h2>
                    <ul className={listClass}>
                        <li>{t.rich("contact", link)}</li>
                    </ul>
                </section>

                {locale !== "ja" && (
                    <p className="text-sm text-on-surface-subtle leading-relaxed">{t("translationNote")}</p>
                )}
            </div>
        </div>
    );
}
