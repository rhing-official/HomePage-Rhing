import { useTranslations } from "next-intl";

type EnvironmentItem = { os: string; detail?: string };

type Props = {
    items: EnvironmentItem[];
    checkedAt: string;
    note?: string;
    className?: string;
};

// サービスページ共通の「動作確認環境」表示。実際に試した環境だけを渡す
export default function EnvironmentList({ items, checkedAt, note, className = "" }: Props) {
    const t = useTranslations("common");
    return (
        <div className={className}>
            <h3 className="text-sm font-bold tracking-widest text-on-surface mb-3">{t("envTitle")}</h3>
            <ul className="space-y-1 text-sm text-on-surface-variant">
                {items.map((item) => (
                    <li key={item.os}>
                        <span className="font-bold">{item.os}</span>
                        {item.detail && <span className="text-on-surface-subtle">{t("envDetail", { detail: item.detail })}</span>}
                    </li>
                ))}
            </ul>
            <p className="mt-3 text-xs text-outline leading-relaxed">
                {note && <>{note}<br /></>}
                {t("envChecked", { date: checkedAt })}
            </p>
        </div>
    );
}
