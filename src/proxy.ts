import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
    // 言語の振り分けから外す: API、Firebaseの認証の経路、_next、拡張子の付く静的ファイル、サイトマップ、言語の接頭辞付きでも、リンクのプレビューの画像
    matcher: ["/((?!api|__|_next|_vercel|sitemap.xml|robots.txt|.*opengraph-image|.*twitter-image|.*\\..*).*)"],
};
