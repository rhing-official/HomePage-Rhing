import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import DesignDetailClient from "./DesignDetailClient";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "designPage" });
    return { title: t("s001"), description: t("s002") };
}

export default async function DesignDetailPage({ params }: { params: Promise<{ packId: string }> }) {
    const { packId } = await params;
    return <DesignDetailClient packId={decodeURIComponent(packId)} />;
}
