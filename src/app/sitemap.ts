import { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
    const baseUrl = 'https://rhing.jp'

    // ルーティング設計に基づいたパスの設定
    const routes = [
        { path: '', priority: 1.0, changefreq: 'daily' },
        { path: '/about', priority: 0.8, changefreq: 'monthly' },
        { path: '/daidai-yokocho', priority: 0.8, changefreq: 'daily' }, // daidai横丁のトップ（ぺったんと意匠の一覧）
        { path: '/services', priority: 0.8, changefreq: 'monthly' },
        { path: '/services/daidai', priority: 0.7, changefreq: 'monthly' }, // 必要に応じて追加・削除してください
        { path: '/services/daidai-yokocho', priority: 0.7, changefreq: 'monthly' },
        { path: '/services/dolce', priority: 0.7, changefreq: 'monthly' },
        { path: '/services/contract/web', priority: 0.7, changefreq: 'monthly' },
        { path: '/services/contract/app', priority: 0.7, changefreq: 'monthly' },
        { path: '/contact', priority: 0.8, changefreq: 'monthly' },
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

    return routes.map((route) => ({
        url: `${baseUrl}${route.path}`,
        // lastModifiedは入れない。実際の更新日と合わない値を毎回返すと、検索エンジンに信用されなくなる為
        changeFrequency: route.changefreq as MetadataRoute.Sitemap[number]["changeFrequency"],
        priority: route.priority,
    }))
}