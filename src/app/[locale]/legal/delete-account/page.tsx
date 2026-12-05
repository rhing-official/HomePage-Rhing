import { Metadata } from "next";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = {
    title: "Rhing Seedとデータの削除 | DaiDai | Rhing",
    description: "Rhingが運営するメッセージアプリ DaiDai を含む、Rhingのサービスで使うRhing Seedと、データの削除の方法、削除されるデータについてご説明します。",
};

const sectionClass =
    "bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500";
const h2Class = "text-2xl font-black text-on-surface mb-8 tracking-wide border-b border-on-surface/10 pb-4";
const listClass = "list-disc pl-6 space-y-3 leading-relaxed text-lg text-on-surface-variant";
const linkClass = "underline hover:text-on-surface";
const buttonClass =
    "inline-block px-8 py-3 rounded-full bg-surface-container-lowest/70 backdrop-blur-sm border border-glass-edge/80 shadow-sm text-primary hover:text-primary hover:border-primary/40 hover:bg-surface-container-lowest/90 hover:shadow-md transition-all duration-300 text-center";

export default function DeleteAccountPage() {
    return (
        <div className="container mx-auto px-6 pb-32 max-w-4xl">
            <div className="mb-16 relative flex flex-col items-center justify-center text-center md:min-h-40 lg:min-h-48">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">DELETE ACCOUNT</h1>
                <p className="text-on-surface-subtle tracking-wider text-sm">Rhing Seedとデータの削除</p>
            </div>

            <div className="space-y-16">
                <section className={sectionClass}>
                    <p className="text-on-surface-variant leading-loose text-lg font-medium">
                        このページは、Rhingが運営するメッセージアプリ DaiDai から、Rhing Seedと、データを削除する方法を説明します。Rhing Seedは、Rhingのサービス全てで共通して使えます。そのため、Rhing Seedを削除すると、他のRhingのサービスでも使えなくなります。削除は、アプリの外からも、Webでログインして行えます。
                    </p>
                </section>

                <section className={sectionClass}>
                    <h2 className={h2Class}>削除の方法</h2>
                    <ul className={listClass}>
                        <li>DaiDaiアプリの、設定の「アカウント」から、Rhing Seedを削除します。</li>
                        <li>アプリを入れていない場合や、アンインストールした場合は、WebでRhing Seedにログインして削除します。次のどちらからでも出来ます。</li>
                    </ul>
                    <ul className="list-disc pl-12 space-y-3 leading-relaxed text-lg text-on-surface-variant mt-3">
                        <li>
                            Rhing公式サイトの<Link href="/login" className={linkClass}>ログインページ</Link>で、ログインして「アカウントを削除」を選ぶ。
                        </li>
                        <li>
                            <a href="https://daidai.rhing.jp/" className={linkClass}>DaiDaiのWeb版</a>を開いてログインし、アプリと同じく、設定の「アカウント」から削除する。
                        </li>
                    </ul>
                    <div className="mt-8">
                        <Link href="/login" className={buttonClass}>ログインして削除する</Link>
                    </div>
                </section>

                <section className={sectionClass}>
                    <h2 className={h2Class}>2通りの削除</h2>
                    <ul className={listClass}>
                        <li>通常の削除は、申請から30日間、情報を保持します。この間にログインすると、復元出来ます。何もしないまま日本時間の31日目の0時になると、完全に削除します。</li>
                        <li>即時の削除は、その場で完全に削除します。復元は出来ません。</li>
                    </ul>
                </section>

                <section className={sectionClass}>
                    <h2 className={h2Class}>削除出来ない場合と、通知</h2>
                    <ul className={listClass}>
                        <li>広場の長を務めている間は、削除出来ません。先に、別のメンバーへ長を譲ってください。</li>
                        <li>一対の相手には、削除の通知が届きます。広場には、削除の通知だけが出ます。</li>
                    </ul>
                </section>

                <section className={sectionClass}>
                    <h2 className={h2Class}>削除されるデータと、残るデータ</h2>
                    <ul className={listClass}>
                        <li>
                            Rhing Seedに紐づく情報は、削除されます。Rhing Seed自体、デバイスID、意匠の投稿、居住地などです。項目の一覧は、<Link href="/legal/privacy" className={linkClass}>プライバシーポリシー</Link>の「収集する情報」をご覧ください。
                        </li>
                        <li>
                            決済の情報は、決済代行事業者が、法令で定められた期間、保持します。Rhing Seedを削除しても、この情報は残ります。
                        </li>
                    </ul>
                </section>

                <section className={sectionClass}>
                    <h2 className={h2Class}>ログインできない場合</h2>
                    <p className="leading-relaxed text-lg text-on-surface-variant">
                        ログインできず、削除の操作が出来ない場合は、<Link href="/contact" className={linkClass}>お問い合わせ</Link>のフォームからご連絡ください。
                    </p>
                </section>
            </div>
        </div>
    );
}
