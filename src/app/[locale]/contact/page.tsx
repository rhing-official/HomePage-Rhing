import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { localizedMetadata } from "@/i18n/alternates";
import { Suspense } from "react";
import ContactForm from "./ContactForm";
import { siteConfig } from "@/data/siteConfig";
import CtaCard from "@/components/ui/CtaCard";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "contact" });
    return { title: t("metaTitle"), description: t("metaDescription"), ...localizedMetadata(locale, "/contact") };
}

export default async function ContactPage() {
    const t = await getTranslations("contact");
    return (
        <div className="w-full pb-32">
            <div className="container mx-auto px-6 pb-16 max-w-4xl">
                {/* ページタイトル。ブロックは付けない（概要ページに揃える） */}
                <div className="mb-16 relative flex flex-col items-center justify-center text-center md:min-h-40 lg:min-h-48">
                    <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">CONTACT</h1>
                    <p className="text-on-surface-subtle tracking-wider text-sm">{t("pageTitle")}</p>
                </div>
            </div>

            {/* フォーム本体を読み込みます */}
            <Suspense fallback={<div className="text-center text-on-surface-subtle tracking-widest">{t("loading")}</div>}>
                <ContactForm />
            </Suspense>

            {/* Discordサーバーへの導線 */}
            <div className="container mx-auto px-6 max-w-3xl mt-12">
                <CtaCard
                    href={siteConfig.socialLinks.discord}
                    label="DISCORD"
                    title={t("discordTitle")}
                    caption={t("discordCaption")}
                    heading="h2"
                    className="mx-auto"
                />
            </div>
        </div>
    );
}
