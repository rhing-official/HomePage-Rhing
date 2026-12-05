import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import NoticesClient from "./NoticesClient";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "noticesPage" });
    return { title: t("s001"), robots: { index: false, follow: false } };
}

export default function NoticesPage() {
    return <NoticesClient />;
}
