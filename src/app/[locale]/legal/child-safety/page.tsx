import { Metadata } from "next";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = {
    title: "子どもの安全基準 | DaiDai | Rhing",
    description:
        "Rhingが運営するメッセージアプリDaiDaiの、児童の性的虐待と搾取への基準を説明します。Child safety standards for DaiDai, operated by Rhing.",
};

const REPORT_FORM_HREF = "/contact?type=user&category=" + encodeURIComponent("子どもの安全に関する通報");

const cardClass =
    "bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 border border-glass-edge/80 border-l-4 border-l-on-surface shadow-elevation-1 rounded-r-m3-lg hover:bg-surface-container-lowest/60 hover:shadow-elevation-3 transition-all duration-500";

const headingClass =
    "text-2xl font-black text-on-surface mb-8 tracking-wide border-b border-on-surface/10 pb-4";

const jaClass = "list-disc pl-6 space-y-3 leading-loose text-lg text-on-surface-variant";

const enBlockClass = "mt-8 pt-6 border-t border-on-surface/10";

const enClass = "list-disc pl-6 space-y-2 leading-relaxed text-on-surface-variant";

const reportReasonsJa = ["嫌がらせ", "スパム", "性的な内容", "子どもの安全に関わる内容", "暴力", "違法", "なりすまし", "その他"];
const reportReasonsEn = [
    "Harassment",
    "Spam",
    "Sexual content",
    "Child safety concern",
    "Violence",
    "Illegal content",
    "Impersonation",
    "Other",
];

export default function ChildSafetyPage() {
    return (
        <div className="container mx-auto px-6 pb-32 max-w-4xl">
            <div className="mb-16 relative flex flex-col items-center justify-center text-center md:min-h-40 lg:min-h-48">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">CHILD SAFETY</h1>
                <p className="text-on-surface-subtle tracking-wider text-sm">DaiDaiの子どもの安全基準</p>
                <p className="text-on-surface-subtle tracking-wider text-sm mt-1">Child Safety Standards for DaiDai</p>
            </div>

            <div className="space-y-16">
                {/* 基本方針 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>基本方針 / Policy</h2>
                    <ul className={jaClass}>
                        <li>
                            DaiDaiは、Rhingが運営するメッセージアプリです。Rhingは、DaiDaiで、児童の性的虐待と搾取（CSAE: Child Sexual Abuse and Exploitation）に当たるコンテンツや行為を、一切認めません。
                        </li>
                    </ul>
                    <div className={enBlockClass}>
                        <ul className={enClass}>
                            <li>
                                DaiDai is a messaging app operated by Rhing. Rhing does not tolerate any content or behavior in DaiDai that constitutes child sexual abuse and exploitation, known as CSAE.
                            </li>
                        </ul>
                    </div>
                </section>

                {/* アプリ内の通報 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>アプリ内の通報 / In-app reporting</h2>
                    <ul className={jaClass}>
                        <li>DaiDaiには、アプリ内の通報の機能が有ります。ユーザーは、メッセージやアカウントを、アプリの中から通報出来ます。</li>
                        <li>通報の理由は、次の中から選びます。</li>
                    </ul>
                    <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-on-surface-variant">
                        {reportReasonsJa.map((reason) => (
                            <li key={reason} className="bg-surface-container-lowest/50 border border-glass-edge/40 p-3 rounded-lg">
                                {reason}
                            </li>
                        ))}
                    </ul>
                    <div className={enBlockClass}>
                        <ul className={enClass}>
                            <li>DaiDai has an in-app reporting feature. Users can report messages and accounts from within the app.</li>
                            <li>The reasons for a report are: {reportReasonsEn.join(", ")}.</li>
                        </ul>
                    </div>
                </section>

                {/* 運営の対応 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>通報への対応 / How we respond</h2>
                    <ul className={jaClass}>
                        <li>運営は、通報を受けて、該当するアカウントの停止や削除が出来ます。</li>
                        <li>アカウントの停止は、運営の管理画面から行います。その操作は、監査ログに残ります。</li>
                    </ul>
                    <div className={enBlockClass}>
                        <ul className={enClass}>
                            <li>Upon receiving a report, we can suspend or delete the account concerned.</li>
                            <li>Suspensions are carried out from our administrative console, and each action is recorded in an audit log.</li>
                        </ul>
                    </div>
                </section>

                {/* 友達の承認とブロック */}
                <section className={cardClass}>
                    <h2 className={headingClass}>友達の承認とブロック / Friend approval and blocking</h2>
                    <ul className={jaClass}>
                        <li>友達の追加は、承認制です。知らない相手からのメッセージは、承認しない限り届きません。</li>
                        <li>ブロックの機能が有ります。ブロックしたことは、相手には伝わりません。</li>
                    </ul>
                    <div className={enBlockClass}>
                        <ul className={enClass}>
                            <li>Adding a friend requires approval. Messages from people you do not know do not reach you unless you approve them.</li>
                            <li>Users can block other users. The blocked user is not told that they have been blocked.</li>
                        </ul>
                    </div>
                </section>

                {/* 監視の範囲 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>監視の範囲 / Scope of monitoring</h2>
                    <ul className={jaClass}>
                        <li>運営は、メッセージの内容を、日常的には監視していません。通報を契機に、対応します。</li>
                        <li>自動の検出や、画像のハッシュ照合は、現在、行っていません。</li>
                    </ul>
                    <div className={enBlockClass}>
                        <ul className={enClass}>
                            <li>We do not routinely monitor the content of messages. We act when a report is made.</li>
                            <li>We do not currently use automated detection or image hash matching.</li>
                        </ul>
                    </div>
                </section>

                {/* 年齢 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>利用の年齢 / Age of users</h2>
                    <ul className={jaClass}>
                        <li>
                            利用規約では、13歳未満の方は、保護者の同意を得た上で利用するものとしています。詳しくは、
                            <Link href="/legal/terms" className="underline hover:text-on-surface">利用規約</Link>
                            をご覧ください。
                        </li>
                    </ul>
                    <div className={enBlockClass}>
                        <ul className={enClass}>
                            <li>
                                Our{" "}
                                <Link href="/legal/terms" className="underline hover:text-on-surface">Terms of Service</Link>{" "}
                                (in Japanese) require that users under 13 obtain a parent or guardian&apos;s consent before using DaiDai.
                            </li>
                        </ul>
                    </div>
                </section>

                {/* 当局への報告 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>関係当局への報告 / Reporting to authorities</h2>
                    <ul className={jaClass}>
                        <li>必要に応じて、関係当局へ報告します。</li>
                    </ul>
                    <div className={enBlockClass}>
                        <ul className={enClass}>
                            <li>Where necessary, we report to the relevant authorities.</li>
                        </ul>
                    </div>
                </section>

                {/* 連絡先 */}
                <section className={cardClass}>
                    <h2 className={headingClass}>連絡先 / Contact</h2>
                    <ul className={jaClass}>
                        <li>
                            子どもの安全に関する通報やご連絡は、
                            <Link href={REPORT_FORM_HREF} className="underline hover:text-on-surface">お問い合わせフォーム</Link>
                            の「子どもの安全に関する通報」からお送りください。
                        </li>
                    </ul>
                    <div className={enBlockClass}>
                        <ul className={enClass}>
                            <li>
                                To report a child safety concern or to contact us, use the{" "}
                                <Link href={REPORT_FORM_HREF} className="underline hover:text-on-surface">contact form</Link>{" "}
                                and choose &ldquo;子どもの安全に関する通報&rdquo; (child safety report) as the inquiry type.
                            </li>
                        </ul>
                    </div>
                </section>
            </div>
        </div>
    );
}
