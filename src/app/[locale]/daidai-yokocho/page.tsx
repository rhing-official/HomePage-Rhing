import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/alternates";
import { getTranslations } from "next-intl/server";
import { getAllStickerPacks } from "@/lib/stickerPacks";
import CatalogClient from "./CatalogClient";
import IntroBanner from "@/components/daidai-yokocho/IntroBanner";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "yokochoHome" });
    return { title: t("s001"), description: t("s002"), ...localizedMetadata(locale, "/daidai-yokocho") };
}

export default async function DaidaiYokochoPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
    const t = await getTranslations("yokochoHome");
    const { kind } = await searchParams;
    const packs = await getAllStickerPacks();

    return (
        <div className="w-full pb-24">
            {/* ページタイトル */}
            <div className="container mx-auto px-6 pb-4 max-w-4xl">
                <div className="relative flex flex-col items-center justify-center text-center md:min-h-[11.5rem] lg:min-h-[13.25rem]">
                    <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">{t("s003")}</h1>
                </div>
            </div>

            <IntroBanner />

            <CatalogClient packs={packs} initialKind={kind === "design" ? "design" : kind === "petan" ? "petan" : undefined} />
        </div>
    );
}
