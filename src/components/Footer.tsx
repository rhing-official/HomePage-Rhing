import { linkTarget } from "@/lib/externalLink";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { siteConfig } from "@/data/siteConfig";
import { getTranslations } from "next-intl/server";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const UnderlineLink = ({ href, children, external = false }: { href: string; children: React.ReactNode; external?: boolean }) => {
    const baseClasses = "group relative inline-block pb-1 text-on-surface font-bold tracking-wide transition-colors lg:whitespace-nowrap max-w-full text-sm xl:text-base";
    const underline = <span className="absolute bottom-0 left-0 w-0 h-[2px] bg-current transition-all duration-300 group-hover:w-full"></span>;

    if (external) {
        return (
            <a href={href} {...linkTarget(href)} className={baseClasses}>
                {children}
                {underline}
            </a>
        );
    }
    return (
        <Link href={href} className={baseClasses}>
            {children}
            {underline}
        </Link>
    );
};

// フッターの「発信・交流」の並び。YouTubeは、動画を公開するまで載せない
const mediaGroups = [
    {
        key: "read",
        links: [
            { name: "Zenn", href: siteConfig.socialLinks.zenn },
            { name: "Qiita", href: siteConfig.socialLinks.qiita },
            { name: "note", href: siteConfig.socialLinks.note },
        ],
    },
    {
        key: "post",
        links: [
            { name: "X", href: siteConfig.socialLinks.x },
            { name: "Instagram", href: siteConfig.socialLinks.instagram },
            { name: "Karotter", href: siteConfig.socialLinks.karotter },
        ],
    },
    {
        key: "gather",
        links: [{ name: "Discord", href: siteConfig.socialLinks.discord }],
    },
    {
        key: "make",
        links: [{ name: "GitHub", href: siteConfig.socialLinks.github }],
    },
];

export default async function Footer() {
    const t = await getTranslations("footer");
    return (
        <footer className="force-light w-full mt-24">
            {/* 左右2カラムの分割を lg（1024px以上）から適用 */}
            <div className="w-full flex flex-col lg:flex-row items-stretch min-h-[400px]">

                {/* 左側：ロゴエリア */}
                <div className="w-full lg:w-1/3 flex items-center justify-center lg:justify-start p-12 lg:pl-24 bg-transparent">
                    <Link href="/">
                        <Image
                            src="/Rhing logo.svg"
                            alt="Rhing"
                            width={1000}
                            height={1000}
                        />
                    </Link>
                </div>

                {/* 右側：リンクエリア */}
                <div className="w-full lg:w-2/3 relative flex">
                    {/* 背景用のシェイプ（斜めカット） */}
                    <div className="absolute inset-0 bg-secondary-container lg:[clip-path:polygon(15%_0,100%_0,100%_100%,0_100%)] rounded-t-m3-xl lg:rounded-none"></div>

                    {/*
                      🌟 修正ポイント2:
                      ・`lg:p-12` にすることで右側の不要な余白を削り、3カラムが横に広がれるスペースを増やします。
                      ・左余白を `lg:pl-[20%]` に調整し、斜めカット（15%）と文字との間の美しいバランスを保ちます。
                    */}
                    <div className="relative z-10 w-full p-12 md:p-16 lg:p-12 xl:p-24 lg:pl-[20%] xl:pl-[24%] grid grid-cols-1 sm:grid-cols-3 gap-12 md:gap-8">

                        {/* お問い合わせ */}
                        <div>
                            <h3 className="text-on-surface font-black text-lg xl:text-xl mb-6 tracking-widest border-b-2 border-on-surface/20 pb-3 pl-2 lg:whitespace-nowrap">
                                {t("contact")}
                            </h3>
                            <ul className="space-y-4 pl-2">
                                <li><UnderlineLink href="/contact?type=user">{t("contactUser")}</UnderlineLink></li>
                                <li><UnderlineLink href="/contact?type=business">{t("contactBusiness")}</UnderlineLink></li>
                            </ul>
                        </div>

                        {/* 法務関連 */}
                        <div>
                            <h3 className="text-on-surface font-black text-lg xl:text-xl mb-6 tracking-widest border-b-2 border-on-surface/20 pb-3 pl-2 lg:whitespace-nowrap">
                                {t("legal")}
                            </h3>
                            <ul className="space-y-4 pl-2">
                                <li><UnderlineLink href="/legal/charter">{t("charter")}</UnderlineLink></li>
                                <li><UnderlineLink href="/legal/privacy">{t("privacy")}</UnderlineLink></li>
                                <li><UnderlineLink href="/legal/terms">{t("terms")}</UnderlineLink></li>
                                <li><UnderlineLink href="/legal/disclaimer">{t("disclaimer")}</UnderlineLink></li>
                                <li><UnderlineLink href="/legal/delete-account">{t("deleteAccount")}</UnderlineLink></li>
                                <li><UnderlineLink href="/legal/child-safety">{t("childSafety")}</UnderlineLink></li>
                                <li><UnderlineLink href="/legal/creator">{t("creator")}</UnderlineLink></li>
                                <li><UnderlineLink href="/about#tokushoho">{t("tokushoho")}</UnderlineLink></li>
                            </ul>
                        </div>

                        {/* 発信・交流。役割ごとに、小見出しで区切る（読む: 発信の本編、呟く: SNS、集う: コミュニティ、作る: ソース） */}
                        <div>
                            <h3 className="text-on-surface font-black text-lg xl:text-xl mb-6 tracking-widest border-b-2 border-on-surface/20 pb-3 pl-2 lg:whitespace-nowrap">
                                {t("media")}
                            </h3>
                            <div className="space-y-5 pl-2">
                                {mediaGroups.map((group) => (
                                    <div key={group.key} className="flex flex-col gap-2 xl:flex-row xl:items-baseline xl:gap-4">
                                        <p className="shrink-0 text-xs font-bold tracking-widest text-on-surface-variant xl:w-10">{t(`mediaGroups.${group.key}`)}</p>
                                        <ul className="flex flex-wrap gap-x-5 gap-y-2">
                                            {group.links.map((link) => (
                                                <li key={link.name}>
                                                    <UnderlineLink href={link.href} external>{link.name}</UnderlineLink>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>

                    </div>
                    <div className="mt-10 pl-2">
                        <LanguageSwitcher label={t("language")} />
                    </div>
                </div>
            </div>
        </footer>
    );
}
