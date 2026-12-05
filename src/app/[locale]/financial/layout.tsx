import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// 数値が入って公開できる段階になるまで、検索には出さない
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "financial" });
    return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
}

export default function FinancialLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
