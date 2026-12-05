import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import ThemePackCreateForm from "./ThemePackCreateForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "creatorPages" });
    return { title: t("metaThemeCreate"), robots: { index: false, follow: false } };
}

export default function CreateThemePackPage() {
    return (
        <Suspense>
            <ThemePackCreateForm />
        </Suspense>
    );
}
