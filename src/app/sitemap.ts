import { MetadataRoute } from 'next'
import { routing } from '@/i18n/routing'

export default function sitemap(): MetadataRoute.Sitemap {
    const baseUrl = 'https://rhing.jp'

    // ルーティング設計に基づいたパスの設定
    const routes = [
        { path: '', priority: 1.0, changefreq: 'daily' },
        { path: '/about', priority: 0.8, changefreq: 'monthly' },
        { path: '/daidai-yokocho', priority: 0.8, changefreq: 'daily' }, // daidai横丁のトップ（ぺったんと意匠の一覧）
        { path: '/daidai-yokocho/walk', priority: 0.7, changefreq: 'daily' }, // daidai横丁の店内を歩くページ
        { path: '/services', priority: 0.8, changefreq: 'monthly' },
        { path: '/services/daidai', priority: 0.7, changefreq: 'monthly' }, // 必要に応じて追加・削除してください
        { path: '/services/daidai-yokocho', priority: 0.7, changefreq: 'monthly' },
        { path: '/services/dolce', priority: 0.7, changefreq: 'monthly' },
        { path: '/services/contract/web', priority: 0.7, changefreq: 'monthly' },
        { path: '/services/contract/app', priority: 0.7, changefreq: 'monthly' },
        { path: '/contact', priority: 0.8, changefreq: 'monthly' },
        { path: '/contact/user', priority: 0.7, changefreq: 'monthly' }, // 利用者のお問い合わせ
        { path: '/contact/business', priority: 0.7, changefreq: 'monthly' }, // 企業のお問い合わせ
        { path: '/donate', priority: 0.6, changefreq: 'monthly' },
        { path: '/financial', priority: 0.6, changefreq: 'monthly' },
        { path: '/legal/charter', priority: 0.5, changefreq: 'monthly' },
        { path: '/legal/privacy', priority: 0.5, changefreq: 'monthly' },
        { path: '/legal/terms', priority: 0.5, changefreq: 'monthly' },
        { path: '/legal/disclaimer', priority: 0.5, changefreq: 'monthly' },
        { path: '/legal/creator', priority: 0.5, changefreq: 'monthly' },
        { path: '/legal/delete-account', priority: 0.5, changefreq: 'monthly' },
        { path: '/legal/child-safety', priority: 0.5, changefreq: 'monthly' },
    ]

    // 英語・仏語の本文を訳し終えたページだけ、言語別のURLを載せる。未訳のページは、/en・/fr でも日本語の本文が出るため、
    // 載せると、同じ内容の重複として検索エンジンに見られる。訳したら、ここへパスを足す。各ページの generateMetadata の localizedMetadata（i18n/alternates.ts）と、同じパスの組にする
    const translatedPaths = new Set<string>(['', '/about', '/contact', '/contact/user', '/contact/business', '/services', '/legal/child-safety', '/legal/charter', '/legal/disclaimer', '/legal/terms', '/legal/creator', '/legal/delete-account', '/legal/privacy', '/services/daidai-yokocho', '/services/dolce', '/services/daidai', '/daidai-yokocho', '/daidai-yokocho/walk'])

    // 日本語は接頭辞なし、他の言語は /en・/fr を付ける。全ての言語のURLを、互いの代替として示す（hreflang）
    const urlFor = (locale: string, path: string) =>
        `${baseUrl}${locale === routing.defaultLocale ? '' : `/${locale}`}${path}` || baseUrl

    return routes.flatMap((route) =>
        (translatedPaths.has(route.path) ? routing.locales : [routing.defaultLocale]).map((locale) => ({
            url: urlFor(locale, route.path),
            ...(translatedPaths.has(route.path)
                ? { alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, urlFor(l, route.path)])) } }
                : {}),
            // lastModifiedは入れない。実際の更新日と合わない値を毎回返すと、検索エンジンに信用されなくなる為
            changeFrequency: route.changefreq as MetadataRoute.Sitemap[number]["changeFrequency"],
            priority: route.priority,
        })),
    )
}
