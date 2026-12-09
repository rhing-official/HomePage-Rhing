import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { localizedMetadata } from "@/i18n/alternates";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "privacy" });
    return { title: t("metaTitle"), description: t("metaDescription"), ...localizedMetadata(locale, "/legal/privacy") };
}

export default async function PrivacyPolicyPage() {
    const t = await getTranslations("privacy");
    const locale = await getLocale();
    const rows = t.raw("rows") as { k: string; p: string; t: string }[];
    return (
        <div className="container mx-auto px-6 pb-32 max-w-4xl">
            {/* ページタイトル。ブロックは付けない（概要ページに揃える） */}
            <div className="mb-16 relative flex flex-col items-center justify-center text-center md:min-h-40 lg:min-h-48">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">PRIVACY POLICY</h1>
                <p className="text-on-surface-subtle tracking-wider text-sm">{t("pageTitle")}</p>
            </div>

            {/* 🌟 ページ全体を統一したスペース設定で管理します */}
            <div className="space-y-16">
                {locale !== "ja" && (
                    <p className="text-sm text-on-surface-subtle leading-relaxed">{t("translationNote")}</p>
                )}

                {/* 基本方針 */}
                {/* 
                  🌟 修正ポイント2: セクション全体をガラス風カードに変更 
                  - bg-surface-container-lowest/40 (半透明), backdrop-blur-md (ぼかし), border-glass-edge/80, shadow-md
                  - 左の太線（border-l-4 border-l-on-surface）は維持しています。色は、ライトでは黒、ダークでは明るい色になる
                */}
                <section className="bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500">
                    <h2 className="text-2xl font-black text-on-surface mb-8 tracking-wide border-b border-on-surface/10 pb-4">{t("basicTitle")}</h2>
                    <p className="text-on-surface-variant leading-loose text-lg font-medium mb-6">
                        {t("basicLead")}
                    </p>
                    {/* 🌟 修正ポイント3: リスト項目自体も重なりのある半透明ガラス調（bg-surface-container-lowest/50 border-glass-edge/40）に */}
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-on-surface-variant">
                        {(t.raw("notCollected") as string[]).map((item) => (
                            <li key={item} className="flex items-center gap-3 bg-surface-container-lowest/50 border border-glass-edge/40 p-4 rounded-lg">
                                <span className="text-red-500 dark:text-red-400 font-bold">・</span> {item}
                            </li>
                        ))}
                    </ul>
                    <p className="text-on-surface-variant leading-loose mt-6">
                        {t("basicNote")}
                    </p>
                </section>

                {/* 収集する情報テーブル */}
                <section className="bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500">
                    <h2 className="text-2xl font-black text-on-surface mb-8 tracking-wide border-b border-on-surface/10 pb-4">{t("collectedTitle")}</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            {/* 🌟 テーブルヘッダーと行のボーダーをガラスに合わせて美しく調整 */}
                            <thead className="bg-on-surface/90 text-surface">
                                <tr>
                                    <th className="p-4 rounded-tl-lg">{t("colItem")}</th>
                                    <th className="p-4">{t("colPurpose")}</th>
                                    <th className="p-4 rounded-tr-lg">{t("colPeriod")}</th>
                                </tr>
                            </thead>
                            <tbody className="text-on-surface-variant">
                                {rows.map((row, i) => (
                                    <tr key={i} className="border-b border-on-surface/10 hover:bg-surface-container-lowest/50 transition-colors">
                                        <td className="p-4 font-bold">{row.k}</td>
                                        <td className="p-4">{row.p}</td>
                                        <td className="p-4">{row.t}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <h3 className="text-lg font-bold text-on-surface mt-10 mb-4">{t("paymentTitle")}</h3>
                    <ul className="list-disc pl-6 space-y-2 leading-relaxed text-on-surface-variant">
                        <li>{t("payment1")}</li>
                        <li>{t("payment2")}</li>
                        <li>{t("payment3")}</li>
                        <li>{t("payment4")}</li>
                    </ul>

                    <h3 className="text-lg font-bold text-on-surface mt-10 mb-4">{t("residenceTitle")}</h3>
                    <ul className="list-disc pl-6 space-y-2 leading-relaxed text-on-surface-variant">
                        <li>{t("residence1")}</li>
                        <li>{t("residence2")}</li>
                        <li>{t("residence3")}</li>
                        <li>{t("residence4")}</li>
                    </ul>
                </section>

                {/* データの取り扱い */}
                <section className="bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500">
                    <h2 className="text-2xl font-black text-on-surface mb-12 tracking-wide border-b border-on-surface/10 pb-4">{t("handlingTitle")}</h2>

                    <div className="text-on-surface">
                        <div className="mb-16"> {/* 1. 暗号化 */}
                            <h4 className="text-2xl font-bold text-on-surface mb-6">{t("enc")}</h4>
                            <ul className="list-disc pl-6 space-y-3 leading-relaxed text-lg text-on-surface-variant">
                                <li>{t("enc1")}</li>
                                <li>{t("enc2")}</li>
                            </ul>
                        </div>

                        <div className="mb-16"> {/* 2. 第三者提供 */}
                            <h4 className="text-2xl font-bold text-on-surface mb-6">{t("third")}</h4>
                            <ul className="list-disc pl-6 space-y-3 leading-relaxed text-lg text-on-surface-variant">
                                <li>{t("third1")}</li>
                                <li>{t("third2")}</li>
                            </ul>
                        </div>

                        <div> {/* 3. データ削除 */}
                            <h4 className="text-2xl font-bold text-on-surface mb-6">{t("del")}</h4>
                            <ul className="list-disc pl-6 space-y-3 leading-relaxed text-lg text-on-surface-variant">
                                <li>{t("del1")}</li>
                                <li>
                                    {t.rich("del2", {
                                        link: (chunks) => (
                                            <Link href="/legal/delete-account" className="underline hover:text-on-surface">{chunks}</Link>
                                        ),
                                    })}
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* 第三者サービステーブル */}
                <section className="bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500">
                    <h2 className="text-2xl font-black text-on-surface mb-6 tracking-wide border-b border-on-surface/10 pb-4">{t("servicesTitle")}</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-on-surface/90 text-surface">
                                    <th className="p-4 rounded-tl-lg">{t("colService")}</th>
                                    <th className="p-4">{t("colUse")}</th>
                                    <th className="p-4 rounded-tr-lg">{t("colData")}</th>
                                </tr>
                            </thead>
                            <tbody className="text-on-surface-variant">
                                <tr className="border-b border-on-surface/10 hover:bg-surface-container-lowest/50 transition-colors">
                                    <td className="p-4 font-bold">Stripe</td>
                                    <td className="p-4">{t("stripeUse")}</td>
                                    <td className="p-4 text-sm">{t("stripeData")}</td>
                                </tr>
                                <tr className="border-b border-on-surface/10 hover:bg-surface-container-lowest/50 transition-colors">
                                    <td className="p-4 font-bold">Google Cloud Platform</td>
                                    <td className="p-4">{t("gcpUse")}</td>
                                    <td className="p-4 text-sm">{t("gcpData")}</td>
                                </tr>
                                <tr className="border-b border-on-surface/10 hover:bg-surface-container-lowest/50 transition-colors">
                                    <td className="p-4 font-bold">NOWPayments</td>
                                    <td className="p-4">{t("npUse")}</td>
                                    <td className="p-4 text-sm">{t("npData")}</td>
                                </tr>
                                <tr className="border-b border-on-surface/10 hover:bg-surface-container-lowest/50 transition-colors">
                                    <td className="p-4 font-bold">Google reCAPTCHA</td>
                                    <td className="p-4">{t("recaptchaUse")}</td>
                                    <td className="p-4 text-sm">{t("recaptchaData")}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* ユーザーの権利 */}
                <section className="bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500">
                    <h2 className="text-2xl font-black text-on-surface mb-6 tracking-wide border-b border-on-surface/10 pb-4">{t("rightsTitle")}</h2>
                    <ul className="list-disc pl-6 space-y-2 text-on-surface-variant text-lg">
                        <li>{t("rights1")}</li>
                        <li>{t("rights2")}</li>
                        <li>{t("rights3")}</li>
                    </ul>
                </section>
            </div>
        </div>
    );
}