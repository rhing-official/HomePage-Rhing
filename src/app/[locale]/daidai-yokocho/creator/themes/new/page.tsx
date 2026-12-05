import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import ThemePackSubmitForm from "./ThemePackSubmitForm";

// 意匠の投稿画面。まだ、メニューや一覧からはリンクしていない（手順①: 投稿の前の、機械の検査まで）
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "creatorPages" });
    return { title: t("metaThemeNew"), robots: { index: false, follow: false } };
}

export default function NewThemePackPage() {
    return <ThemePackSubmitForm />;
}
