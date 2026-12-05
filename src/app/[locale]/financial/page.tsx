import { getTranslations } from "next-intl/server";
import { getFinancialData } from "@/lib/financial";
import FinancialClient from "./FinancialClient";

export const dynamic = "force-dynamic";

export default async function FinancialPage() {
    const years = await getFinancialData();
    const t = await getTranslations("financial");

    return (
        <div className="container mx-auto px-6 pb-24 max-w-5xl">
            {/* ページタイトル */}
            <div className="mb-12 text-center">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">FINANCIAL</h1>
                <p className="text-on-surface-subtle tracking-wider text-sm">{t("pageTitle")}</p>
            </div>

            <FinancialClient years={years} />
        </div>
    );
}
