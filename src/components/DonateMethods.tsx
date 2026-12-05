"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Button from "@/components/ui/Button";

// Stripe の決済リンク（寄付者が金額を入力して支払う。クレジットカード・デビットカード、PayPay有効化後はPayPayも）
const STRIPE_DONATION_URL = "https://buy.stripe.com/8x28wO3FHaw54v0f6p1Jm01";
// NOWPayments の寄付ページ（寄付者が金額を入力して支払う）
const BITCOIN_DONATION_URL = "https://nowpayments.io/donation/rhing";

type Panel = "stripe" | "wallet" | "bitcoin";
// name は、項目が複数あるときは、項目ごとに行を分けて表示する
type Method = { id: string; name: string[] | null; available: boolean; panel: Panel };

const methods: Method[] = [
    { id: "card", name: null, available: true, panel: "stripe" },
    { id: "wallet", name: ["Apple Pay", "Google Pay"], available: true, panel: "wallet" },
    // PayPayは、Stripeでの有効化（審査）が完了したら available を true にする
    { id: "paypay", name: ["PayPay"], available: false, panel: "stripe" },
    { id: "bitcoin", name: null, available: true, panel: "bitcoin" },
];

export default function DonateMethods() {
    const t = useTranslations("donate");
    // 名前は、カードとビットコインだけ、言語で変わる。他（Apple Pay・Google Pay・PayPay）は固有名で、そのまま
    const nameOf = (m: Method): string[] => m.name ?? (t.raw(`methodNames.${m.id}`) as string[]);
    const [selected, setSelected] = useState<string | null>(null);
    const selectedPanel = methods.find((m) => m.id === selected)?.panel ?? null;

    return (
        <div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {methods.map((m) => {
                    const isSelected = selected === m.id;
                    if (!m.available) {
                        return (
                            <div
                                key={m.id}
                                className="flex flex-col items-center justify-center border border-outline/50 text-outline rounded-m3-lg p-6 text-center"
                            >
                                <p className="font-bold tracking-wide mb-1">
                                    {nameOf(m).map((line) => (
                                        <span key={line} className="block">{line}</span>
                                    ))}
                                </p>
                                <p className="text-xs tracking-widest">{t("preparing")}</p>
                            </div>
                        );
                    }
                    return (
                        <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelected(isSelected ? null : m.id)}
                            aria-pressed={isSelected}
                            className={`flex flex-col items-center justify-center rounded-m3-lg p-6 text-center font-bold tracking-wide transition-colors ${
                                isSelected
                                    ? "bg-primary text-on-primary"
                                    : "bg-surface-container-lowest/60 border border-outline text-on-surface hover:bg-surface-container-lowest hover:border-primary"
                            }`}
                        >
                            <p className="mb-1">
                                {nameOf(m).map((line) => (
                                    <span key={line} className="block">{line}</span>
                                ))}
                            </p>
                            <p className="text-xs tracking-widest font-normal">{t("accepting")}</p>
                        </button>
                    );
                })}
            </div>

            {(selectedPanel === "stripe" || selectedPanel === "wallet") && (
                <div className="mt-8 bg-surface-container-lowest/40 backdrop-blur-md border border-glass-edge/80 shadow-elevation-1 rounded-m3-xl p-8 md:p-10">
                    <h3 className="text-lg font-bold text-on-surface tracking-wider mb-4">
                        {selectedPanel === "stripe" ? t("cardTitle") : t("walletTitle")}
                    </h3>
                    <ul className="list-disc pl-6 space-y-2 text-on-surface-variant text-sm leading-relaxed mb-8">
                        {selectedPanel === "stripe" ? (
                            <li>{t("cardLine")}</li>
                        ) : (
                            <>
                                <li>{t("walletLine1")}</li>
                                <li>{t("walletLine2")}</li>
                            </>
                        )}
                        <li>{t("stripeAmount")}</li>
                        <li>{t("noRefund")}</li>
                        <li>{t("stripeExternal")}</li>
                        <li>{t("climate")}</li>
                    </ul>
                    <Button href={STRIPE_DONATION_URL} size="lg" className="w-full sm:w-auto">
                        {t("toCheckout")}
                    </Button>
                </div>
            )}

            {selectedPanel === "bitcoin" && (
                <div className="mt-8 bg-surface-container-lowest/40 backdrop-blur-md border border-glass-edge/80 shadow-elevation-1 rounded-m3-xl p-8 md:p-10">
                    <h3 className="text-lg font-bold text-on-surface tracking-wider mb-4">{t("bitcoinTitle")}</h3>
                    <ul className="list-disc pl-6 space-y-2 text-on-surface-variant text-sm leading-relaxed mb-8">
                        <li>{t("btcAmount")}</li>
                        <li>{t("btcMin")}</li>
                        <li>{t("btcFee")}</li>
                        <li>{t("btcExternal")}</li>
                        <li>{t("btcSmall")}</li>
                        <li>
                            {t.rich("btcHelp", {
                                contact: (chunks) => (
                                    <Link href="/contact?type=user" className="underline underline-offset-4 hover:text-on-surface transition-colors">
                                        {chunks}
                                    </Link>
                                ),
                            })}
                        </li>
                    </ul>
                    <Button href={BITCOIN_DONATION_URL} size="lg" className="w-full sm:w-auto">
                        {t("toDonatePage")}
                    </Button>
                </div>
            )}
        </div>
    );
}
