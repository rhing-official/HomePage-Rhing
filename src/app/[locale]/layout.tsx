import Script from "next/script";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import LocaleChangeWatcher from "@/components/LocaleChangeWatcher";
import { Kiwi_Maru } from "next/font/google";
import "../globals.css";
import SiteLogo from "@/components/SiteLogo";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop"; // 🌟 復活
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { ACCENT_INIT_SCRIPT } from "@/lib/accentTheme";
import AccentSync from "@/components/AccentSync";
import { EMBED_INIT_SCRIPT } from "@/lib/embed";
import EmbedAuth from "@/components/EmbedAuth";
import EmbedChrome from "@/components/EmbedChrome";
import ParticlesLoader from "@/components/ParticlesLoader";
import AccountMenuLoader from "@/components/AccountMenuLoader";

const kiwiMaru = Kiwi_Maru({
    weight: ["300", "400", "500"],
    subsets: ["latin"],
    variable: "--font-kiwi-maru",
    // 日本語フォントは、多数のファイルに分割されていて、先読みを有効にすると、全てをページごとに
    // 先読みしてしまう（応答ヘッダーに45個）。先読みを止め、使う文字の分だけ、必要になってから取る
    // （VPNなど細い回線で重くなるのを避ける、2026-11-17）
    preload: false,
    display: "swap",
});

// リンクのプレビュー（DaiDai・Discord・SNS）に出る、サイト全体の題と説明。画像は、同じ階層の opengraph-image と twitter-image が足す
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "site" });
    const description = t("description");
    return {
        metadataBase: new URL("https://rhing.jp"),
        title: "Rhing",
        description,
        openGraph: { siteName: "Rhing", title: "Rhing", description, type: "website" },
        twitter: { card: "summary_large_image", title: "Rhing", description },
    };
}

// ダークモードに対応している印。ブラウザの組み込みの部品と、Dark Readerなどの拡張が、二重に変換しないための手掛かりになる
export const viewport = { colorScheme: "light dark" };

// Googleの検索結果に表示されるサイト名を「Rhing」にするための構造化データ
const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Rhing",
    alternateName: ["リング"],
    url: "https://rhing.jp/",
};

export function generateStaticParams() {
    return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) notFound();
    setRequestLocale(locale);

    return (
        /* 
          🌟 Dark Reader対策の suppressHydrationWarning はこの位置に残します
        */
        <html lang={locale} className={kiwiMaru.variable} suppressHydrationWarning>
            <head>
                {/* 描画の前に、保存済みの設定かOSの設定から、dark クラスを付ける（ライトで一瞬描かれてから暗くなる、ちらつきを避ける） */}
                <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
                {/* アプリ内のWebView（?embed=1）の時に、描画の前に`data-embed`を付け、アプリの明るさに合わせる。THEME_INIT_SCRIPTの後に置く */}
                <script dangerouslySetInnerHTML={{ __html: EMBED_INIT_SCRIPT }} />
                {/* アクセントカラーで、青を置き換える。アプリ内ならURLで渡された色、そうでなければ、ログイン中の本人の覚えてある色（無ければ青のまま）。EMBED_INIT_SCRIPTの後に置く */}
                <script dangerouslySetInnerHTML={{ __html: ACCENT_INIT_SCRIPT }} />
            </head>
            {/* 
              🌟 修正ポイント: 
              bodyタグの内側で、このように <Header />, <main>, <Footer />, <ScrollToTop /> 
              をそれぞれ元通りに呼び出すことで、画面の上下の表示が完全に復活します。
              
              ※bodyの className（Googleフォント等の設定等）は、既にお使いのものがあればそのまま残して適用してください。
            */}
            <body className="min-h-screen flex flex-col justify-between bg-surface text-on-surface font-sans fold:pl-[var(--fold-content-start)]" suppressHydrationWarning>
                {/* Google Identity Services（daidai横丁のGoogleログインボタン用） */}
                <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />

                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
                />

                {/* ライトとダークの切り替えの間だけ、背景色を受け持つ面（globals.cssの.theme-backdrop） */}
                <div className="theme-backdrop" aria-hidden />

                <NextIntlClientProvider>
                <LocaleChangeWatcher />
                {/* ヘッダーの読み込み */}
                <div className="embed-hide">
                    <Header />
                </div>
                {/* アカウントのメニュー。全てのページに出す。ヘッダーのバーの中へ入る（DaidaiYokochoMenu.tsx） */}
                <div className="embed-hide">
                    <AccountMenuLoader />
                </div>
                <EmbedAuth />
                <AccentSync />
                <EmbedChrome />

                {/* メインコンテンツエリア */}
                {/* ヘッダー（ロゴ・ナビ）がfixed/absoluteでドキュメントの流れから外れているため、ここで上余白を確保する */}
                {/* page-frame と page-shell は、スマホ縦画面でドロワーを開いた間、ページを傾けて奥へ退かせるための包み（Header.tsx、globals.css）。
                    通常時は、見た目も配置も変えない。ヘッダー・ドロワーは、この外に置く */}
                <div className="page-frame flex flex-grow flex-col">
                    {/* 背景の粒子。page-frame の中に置く。外に置くと、ドロワーを開いた時に、画面全体を覆う枠の不透明な背景と、背景の絵の後ろに隠れて消える。
                        中なら、枠の背景の上に描かれ、傾く時も、ページと一緒に動いて、常に見える。embedでは出さない（globals.cssの.embed-hide） */}
                    <ParticlesLoader />
                    <div className="page-shell relative flex flex-grow flex-col">
                        {/* ロゴは、ページの一部。ドロワーを開いて、ページが傾く時に、一緒に動く（page-shell が基準） */}
                        <div className="embed-hide">
                            <SiteLogo />
                        </div>
                        <main className="flex-grow flex flex-col pt-28 lg:pt-40 fold:pt-12">
                            {children}
                        </main>

                        {/* フッターの読み込み */}
                        <div className="embed-hide">
                            <Footer />
                        </div>
                    </div>
                </div>

                {/* スクロールトップボタンの読み込み。ドロワーを開いた間、ページの傾きに追従させる為、枠と同じ動きをする専用の層に置く。
                    枠の中に置くと、傾きを解く瞬間に、置き場が付け替わって、1コマ消えて揺れる */}
                <div className="page-overlay">
                    <div className="embed-hide">
                        <ScrollToTop />
                    </div>
                </div>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}