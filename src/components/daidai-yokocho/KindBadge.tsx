import type { ItemKind } from "@/lib/mixedList";
import { useTranslations } from "next-intl";

type TFn = ReturnType<typeof useTranslations>;

const META = (t: TFn): Record<ItemKind, { label: string; className: string }> => ({
    petan: { label: t("s001"), className: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-200" },
    design: { label: t("s002"), className: "bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-200" },
});

// お気に入りとカートの、ぺったんと意匠を混ぜた一覧で、種別を見分ける小さなバッジ
export default function KindBadge({ kind, className = "" }: { kind: ItemKind; className?: string }) {
    const t = useTranslations("kindBadge");
    const m = META(t)[kind];
    return <span className={`inline-block shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider ${m.className} ${className}`}>{m.label}</span>;
}
