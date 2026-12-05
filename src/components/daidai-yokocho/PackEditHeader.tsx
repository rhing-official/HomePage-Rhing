import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";

// ぺったんの編集画面の見出し。公開中か下書きかを、バッジと1行の説明で区別する（見出しは、どちらも「ぺったんの編集」）
export default function PackEditHeader({ status }: { status: "published" | "draft" }) {
    const t = useTranslations("packEditHeader");
    const published = status === "published";
    return (
        <div className="mb-12">
            <h1 className="flex flex-wrap items-center gap-x-3 gap-y-2 text-3xl font-bold tracking-widest text-on-surface">
                <Pencil className="w-7 h-7 shrink-0" aria-hidden />
                {t("s001")}
                <span
                    className={`rounded-full px-3 py-1 text-xs font-bold tracking-wider ${
                        published
                            ? "bg-primary text-on-primary"
                            : "border border-dashed border-primary/60 bg-primary-container text-on-primary-container"
                    }`}
                >
                    {published ? t("s002") : t("s003")}
                </span>
            </h1>
            <p className="mt-3 text-sm text-on-surface-subtle">
                {published
                    ? t("s004")
                    : t("s005")}
            </p>
        </div>
    );
}
