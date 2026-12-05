import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import AdminClient from "./AdminClient";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "creatorPages" });
    return { title: t("metaAdmin"), robots: { index: false, follow: false } };
}

export default function DaidaiYokochoAdminPage() {
    return <AdminClient />;
}
