import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { localizedMetadata } from "@/i18n/alternates";
import { CONTACT_TYPES, isContactType } from "@/lib/contactType";
import ContactPageBody from "../ContactPageBody";

// /contact/user（利用者）と /contact/business（企業）。旧URLの /contact/personal は /contact/user へ転送し、/contact?type= も /contact で動き続ける
export function generateStaticParams() {
    return CONTACT_TYPES.map((type) => ({ type }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; type: string }> }): Promise<Metadata> {
    const { locale, type } = await params;
    if (!isContactType(type)) return {};
    const t = await getTranslations({ locale, namespace: "contact" });
    return { title: t("metaTitle"), description: t("metaDescription"), ...localizedMetadata(locale, `/contact/${type}`) };
}

export default async function ContactTypePage({ params }: { params: Promise<{ locale: string; type: string }> }) {
    const { locale, type } = await params;
    if (type === "personal") redirect(`${locale === "ja" ? "" : `/${locale}`}/contact/user`);
    if (!isContactType(type)) notFound();
    setRequestLocale(locale);
    return <ContactPageBody type={type} />;
}
