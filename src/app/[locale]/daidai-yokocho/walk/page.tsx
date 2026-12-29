import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { localizedMetadata } from "@/i18n/alternates";
import { getAllStickerPacks } from "@/lib/stickerPacks";
import { MAX_WALK_PRODUCTS } from "@/lib/walkTimeline";
import WalkExperience from "@/components/daidai-yokocho/WalkExperience";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "yokochoWalk" });
    return { title: t("title"), description: t("description"), ...localizedMetadata(locale, "/daidai-yokocho/walk") };
}

export default async function DaidaiYokochoWalkPage() {
    const t = await getTranslations("yokochoWalk");
    // 新しい順。限定公開は含まれない
    const packs = (await getAllStickerPacks()).slice(0, MAX_WALK_PRODUCTS);

    return (
        // main の上の余白を打ち消し、景色を画面の上端から始める
        <div className="-mt-28 w-full lg:-mt-40 fold:-mt-12">
            <h1 className="sr-only">{t("heading")}</h1>
            <WalkExperience packs={packs} />
        </div>
    );
}
