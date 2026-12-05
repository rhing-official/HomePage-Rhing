import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Rhing憲章 | Rhing",
    description: "Rhingが掲げる運営理念とユーザーとの誓いを記した憲章です。",
};

// 条文を配列で管理することで、コードをスッキリさせます。
// itemsは、条文の中の箇条書き（一、二、…）。closingは、箇条書きの後に置く締めの文。
type Article = { title: string; content: string; items?: string[]; closing?: string };

const articles: Article[] = [
    { title: "前文", content: "Rhingは、ユーザー個々の自由と尊厳を守り、表現者が正当な対価を得られる、透明で持続可能なデジタル空間を創造します。広告やデータ売却に依存せず、ユーザーとの信頼関係に基づくサブスクリプションモデルを採用し、全ての関係者に誠実であることを誓います。" },
    { title: "第一条：ユーザーの自由と尊厳", content: "Rhingは、いかなる権力や資本からもユーザーの自由を守る。運営による発言の削除や改竄は、これを永久に禁ずる。ユーザーは自らの意思で情報を発信し、交流し、表現する権利を有する。" },
    { title: "第二条：情報の独立", content: "ユーザーのプライバシーは、国家や企業による情報の独占や買い取りから守るものとする。国との連携においても、個人情報の開示や管理権限の譲渡には応じない。マイナンバー・電話番号・詳細な住所の登録は行わない。" },
    { title: "第三条：クリエイターの正当な利益", content: "「守る」という言葉は、表現者の権利・生活・利益も守ることを意味する。巨大なプラットフォームによる搾取を排除し、彼らに正当な対価が届く仕組みを維持する。手数料は最小限に抑え、透明性を保つ。" },
    { title: "第四条：個人情報の不保持", content: "マイナンバー・電話番号・メールアドレス・詳細な住所・現在地（位置情報）の登録は一切行わない。但し、機能の提供に必要な範囲で、お住まいの国・地域（居住地）のみ、ユーザー自身の申告に基づき本人だけが閲覧出来る形で保存する。ユーザーは匿名性を保ちながら、信頼出来るIDとしてRhing Seedを持つ権利を有する。" },
    { title: "第五条：美学としての「整う」", content: "広告や過剰な機能を排除し、情報の視認性と使い心地を最優先する。ユーザーの時間を奪う「ごちゃごちゃ感」を許さず、本質的な価値を提供する。" },
    { title: "第六条：透明性と説明責任", content: "運営方針・収益構造・データの取り扱いについて常に透明であることを約束する。重要な変更については事前に説明し、ユーザーの意見を取り入れる。" },
    {
        title: "第七条：買収と事業の譲渡",
        content: "Rhingは、この憲章を守る相手に限り、買収や事業の譲渡に応じることがある。次の全てを満たさない相手には、応じない。",
        items: [
            "一、この憲章の各条を引き継ぎ、守ることを、書面で約束すること。",
            "二、ユーザーの個人情報を、広告・販売・目的外の利用に使わず、ユーザー自身の同意が無ければ、引き継がないこと。",
            "三、広告を入れず、クリエイターの取り分を、今より下げないこと。",
            "四、国家や特定の権力の支配を受けないこと。",
            "五、応じる前に、理由と条件を公表し、ユーザーの意見を聞く期間を設けること。",
        ],
        closing: "ユーザーとの信頼関係を守る為、この憲章に反する資本や権力の介入は、これまでどおり拒否する。",
    },
    { title: "第八条：憲章の改定", content: "この憲章を改める時は、事前に理由と内容を公表し、ユーザーの意見を聞いた上で行う。改めた日と内容は、記録して公開する。" },
];

export default function CharterPage() {
    return (
        <div className="container mx-auto px-6 pb-32 max-w-4xl">
            {/* ページタイトル。ブロックは付けない（概要ページに揃える） */}
            <div className="mb-16 relative flex flex-col items-center justify-center text-center md:min-h-40 lg:min-h-48">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">CHARTER</h1>
                <p className="text-on-surface-subtle tracking-wider text-sm">Rhing憲章</p>
            </div>

            {/* 条文リスト */}
            <div className="space-y-12">
                {articles.map((article, index) => (
                    /* 
                      🌟 修正ポイント2: 条文カードをガラスデザイン仕様に変更 
                      - 左の太い境界線（border-l-4 border-l-on-surface）の風格は維持しています。色は、ライトでは黒、ダークでは明るい色になる。
                      - bg-surface-container-lowest/40, backdrop-blur-md, border-glass-edge/80 (他3辺の境界線) を設定しています。
                      - ホバー時には、明るいガラス（hover:bg-surface-container-lowest/60）とほのかなブルーの影（hover:shadow-blue-300/10）へ滑らかに遷移します。
                    */
                    <section
                        key={index}
                        className="bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500"
                    >
                        {/* 🌟 区切り線をガラスの透過率に合うように微調整 */}
                        <h3 className="text-2xl font-black text-on-surface mb-6 tracking-wide border-b border-on-surface/10 pb-4">
                            {article.title}
                        </h3>
                        <p className="text-on-surface-variant leading-loose text-lg font-medium">
                            {article.content}
                        </p>
                        {article.items && (
                            <ul className="mt-4 space-y-3 text-on-surface-variant leading-loose text-lg font-medium">
                                {article.items.map((item) => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        )}
                        {article.closing && (
                            <p className="mt-4 text-on-surface-variant leading-loose text-lg font-medium">
                                {article.closing}
                            </p>
                        )}
                    </section>
                ))}
            </div>
        </div>
    );
}