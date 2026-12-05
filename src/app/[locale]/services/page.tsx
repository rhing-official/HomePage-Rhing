import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { localizedMetadata } from "@/i18n/alternates";
import ServicesTabs from "./ServicesTabs";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "servicesPage" });
    return { title: t("metaTitle"), description: t("metaDescription"), ...localizedMetadata(locale, "/services") };
}

export default async function ServicesPage() {
    const t = await getTranslations("servicesPage");
    return (
        <div className="w-full pb-24">
            {/* ページタイトル */}
            <div className="container mx-auto px-6 pb-4 max-w-4xl">
                <div className="mb-8 relative flex flex-col items-center justify-center text-center">
                    <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">SERVICES</h1>
                    <p className="text-on-surface-subtle tracking-wider text-sm">{t("pageTitle")}</p>
                </div>
            </div>

            <Suspense>
                <ServicesTabs />
            </Suspense>
        </div>
    );
}
