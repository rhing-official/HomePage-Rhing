import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { localizedMetadata } from "@/i18n/alternates";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "deleteAccount" });
    return { title: t("metaTitle"), description: t("metaDescription"), ...localizedMetadata(locale, "/legal/delete-account") };
}

const sectionClass =
    "bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500";
const h2Class = "text-2xl font-black text-on-surface mb-8 tracking-wide border-b border-on-surface/10 pb-4";
const listClass = "list-disc pl-6 space-y-3 leading-relaxed text-lg text-on-surface-variant";
const linkClass = "underline hover:text-on-surface";
const buttonClass =
    "inline-block px-8 py-3 rounded-full bg-surface-container-lowest/70 backdrop-blur-sm border border-glass-edge/80 shadow-sm text-primary-text hover:text-primary-text hover:border-primary/40 hover:bg-surface-container-lowest/90 hover:shadow-md transition-all duration-300 text-center";

export default async function DeleteAccountPage() {
    const t = await getTranslations("deleteAccount");
    const locale = await getLocale();
    const link = {
        login: (chunks: React.ReactNode) => <Link href="/login" className={linkClass}>{chunks}</Link>,
        web: (chunks: React.ReactNode) => <a href="https://daidai.rhing.jp/" className={linkClass}>{chunks}</a>,
        privacy: (chunks: React.ReactNode) => <Link href="/legal/privacy" className={linkClass}>{chunks}</Link>,
        contact: (chunks: React.ReactNode) => <Link href="/contact" className={linkClass}>{chunks}</Link>,
    };
    return (
        <div className="container mx-auto px-6 pb-32 max-w-4xl">
            <div className="mb-16 relative flex flex-col items-center justify-center text-center md:min-h-40 lg:min-h-48">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">DELETE ACCOUNT</h1>
                <p className="text-on-surface-subtle tracking-wider text-sm">{t("pageTitle")}</p>
            </div>

            <div className="space-y-16">
                {locale !== "ja" && (
                    <p className="text-sm text-on-surface-subtle leading-relaxed">{t("translationNote")}</p>
                )}
                <section className={sectionClass}>
                    <p className="text-on-surface-variant leading-loose text-lg font-medium">
                        {t("intro")}
                    </p>
                </section>

                <section className={sectionClass}>
                    <h2 className={h2Class}>{t("howTitle")}</h2>
                    <ul className={listClass}>
                        <li>{t("how1")}</li>
                        <li>{t("how2")}</li>
                    </ul>
                    <ul className="list-disc pl-12 space-y-3 leading-relaxed text-lg text-on-surface-variant mt-3">
                        <li>
                            {t.rich("howWeb1", link)}
                        </li>
                        <li>
                            {t.rich("howWeb2", link)}
                        </li>
                    </ul>
                    <div className="mt-8">
                        <Link href="/login" className={buttonClass}>{t("loginAndDelete")}</Link>
                    </div>
                </section>

                <section className={sectionClass}>
                    <h2 className={h2Class}>{t("twoWaysTitle")}</h2>
                    <ul className={listClass}>
                        <li>{t("normalDelete")}</li>
                        <li>{t("immediateDelete")}</li>
                    </ul>
                </section>

                <section className={sectionClass}>
                    <h2 className={h2Class}>{t("cannotTitle")}</h2>
                    <ul className={listClass}>
                        <li>{t("cannot1")}</li>
                        <li>{t("cannot2")}</li>
                    </ul>
                </section>

                <section className={sectionClass}>
                    <h2 className={h2Class}>{t("dataTitle")}</h2>
                    <ul className={listClass}>
                        <li>
                            {t.rich("data1", link)}
                        </li>
                        <li>
                            {t("data2")}
                        </li>
                    </ul>
                </section>

                <section className={sectionClass}>
                    <h2 className={h2Class}>{t("noLoginTitle")}</h2>
                    <p className="leading-relaxed text-lg text-on-surface-variant">
                        {t.rich("noLogin", link)}
                    </p>
                </section>
            </div>
        </div>
    );
}
