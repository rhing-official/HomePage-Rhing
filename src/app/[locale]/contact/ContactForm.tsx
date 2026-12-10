"use client";

import { useSearchParams } from "next/navigation";
import { useState, useEffect, useMemo, useRef } from "react";
import Script from "next/script";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslations } from "next-intl";
import { uploadContactAttachment } from "@/lib/firebaseStorage";

const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
const MAX_ATTACHMENTS = 3;
const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024; // 5MB

// window.grecaptcha.ready()のコールバックが実行される前にexecute()を呼ぶと
// 失敗するため、readyを挟んでからexecuteする。
async function getRecaptchaToken(): Promise<string> {
    if (!RECAPTCHA_SITE_KEY || !window.grecaptcha) {
        throw new Error("reCAPTCHAが読み込まれていません");
    }
    const grecaptcha = window.grecaptcha;
    return new Promise((resolve, reject) => {
        grecaptcha.ready(() => {
            grecaptcha.execute(RECAPTCHA_SITE_KEY, { action: "contact" }).then(resolve, reject);
        });
    });
}

export default function ContactForm() {
    const t = useTranslations("contact");
    const searchParams = useSearchParams();
    const typeQuery = searchParams.get("type");

    // 🌟 修正ポイント: 欠落していた activeTab の状態（State）定義を追加します
    const [activeTab, setActiveTab] = useState<"user" | "business">(typeQuery === "business" ? "business" : "user");

    // 送信ステータスを管理する状態
    const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");

    // 返信先を書いたかで、送信完了の文を切り替える
    const [sentWithEmail, setSentWithEmail] = useState(false);

    // 添付画像（貼り付け・ファイル選択・ドラッグ&ドロップの3方式に対応）
    const [attachments, setAttachments] = useState<File[]>([]);
    const [attachmentError, setAttachmentError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (typeQuery === "business") setActiveTab("business");
        if (typeQuery === "user") setActiveTab("user");
    }, [typeQuery]);

    // 送信ボタンはフォームの下端に在り、押した位置のままだと、完了の表示が画面の上に隠れる。最上部へ飛ばす。
    // behaviorを明示して、滑らかなスクロールの設定が有るブラウザでも飛ばす（ScrollToTop.tsxと同じ）
    useEffect(() => {
        if (status === "success") window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, [status]);

    const previewUrls = useMemo(() => attachments.map((file) => URL.createObjectURL(file)), [attachments]);
    useEffect(() => {
        return () => {
            previewUrls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, [previewUrls]);

    // ファイル選択・ドラッグ&ドロップ・クリップボード貼り付けの3方式共通の追加処理
    const addAttachments = (files: File[]) => {
        const imageFiles = files.filter((file) => file.type.startsWith("image/"));
        if (imageFiles.length === 0) {
            setAttachmentError(t("errImageOnly"));
            return;
        }
        const oversized = imageFiles.some((file) => file.size > MAX_ATTACHMENT_SIZE);
        if (oversized) {
            setAttachmentError(t("errTooLarge"));
            return;
        }
        setAttachments((prev) => {
            const next = [...prev, ...imageFiles].slice(0, MAX_ATTACHMENTS);
            if (prev.length + imageFiles.length > MAX_ATTACHMENTS) {
                setAttachmentError(t("errTooMany", { max: MAX_ATTACHMENTS }));
            } else {
                setAttachmentError(null);
            }
            return next;
        });
    };

    const removeAttachment = (index: number) => {
        setAttachments((prev) => prev.filter((_, i) => i !== index));
        setAttachmentError(null);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        addAttachments(Array.from(e.dataTransfer.files));
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLFormElement>) => {
        const files = Array.from(e.clipboardData.items)
            .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
            .map((item) => item.getAsFile())
            .filter((file): file is File => file !== null);
        if (files.length > 0) addAttachments(files);
    };

    // GASへ非同期でデータを送信するハンドラー
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setStatus("submitting");

        const formData = new FormData(e.currentTarget);

        // ハニーポット（botcheck）が埋まっている場合は、スパムボット対策として送信成功を装い中断します
        if (formData.get("botcheck")) {
            setStatus("success");
            return;
        }

        const fields: Record<string, string> = {};
        formData.forEach((value, key) => {
            if (key !== "botcheck") fields[key] = value.toString();
        });

        try {
            const attachmentUrls = await Promise.all(attachments.map((file) => uploadContactAttachment(file)));
            const recaptchaToken = await getRecaptchaToken();

            const res = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    activeTab,
                    fields,
                    attachmentUrls,
                    recaptchaToken,
                    botcheck: "",
                }),
            });
            const data = (await res.json()) as { success: boolean };

            if (res.ok && data.success) {
                setSentWithEmail(Boolean(fields["メールアドレス"]));
                setStatus("success");
            } else {
                setStatus("error");
            }
        } catch (error) {
            console.error("送信エラー:", error);
            setStatus("error");
        }
    };

    return (
        <div className="container mx-auto px-6 max-w-3xl">
            {RECAPTCHA_SITE_KEY && (
                <Script src={`https://www.google.com/recaptcha/api.js?render=${RECAPTCHA_SITE_KEY}`} strategy="afterInteractive" />
            )}

            {/* タブ切り替えボタン */}
            <div className="flex justify-center gap-4 sm:gap-12 border-b border-outline-variant mb-12">
                <button
                    disabled={status === "submitting"}
                    onClick={() => setActiveTab("user")}
                    className={`px-4 sm:px-8 py-4 text-center font-bold tracking-widest transition-colors ${activeTab === "user" ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400" : "text-outline hover:text-on-surface-variant"
                        } disabled:opacity-50`}
                >
                    {t("tabUser")}
                </button>
                <button
                    disabled={status === "submitting"}
                    onClick={() => setActiveTab("business")}
                    className={`px-4 sm:px-8 py-4 text-center font-bold tracking-widest transition-colors ${activeTab === "business" ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400" : "text-outline hover:text-on-surface-variant"
                        } disabled:opacity-50`}
                >
                    {t("tabBusiness")}
                </button>
            </div>

            {/* 送信状態に応じた表示の切り替え */}
            <AnimatePresence mode="wait">
                {status === "success" ? (
                    /* 送信成功画面（ガラス風カード） */
                    <motion.div
                        key="success-message"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="text-center py-16 bg-surface-container-lowest/40 backdrop-blur-md border border-glass-edge/80 shadow-md shadow-outline-variant/30 rounded-2xl p-8 md:p-12"
                    >
                        <div className="w-16 h-16 bg-green-50/80 dark:bg-green-950/40 border border-green-200/40 dark:border-green-800 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path>
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold text-on-surface mb-4 tracking-wider">{t("sentTitle")}</h2>
                        <p className="text-on-surface-subtle leading-relaxed max-w-md mx-auto">
                            {sentWithEmail ? t("sentBody") : t("sentBodyNoReply")}
                        </p>
                        <button
                            onClick={() => {
                                setStatus("idle");
                                setAttachments([]);
                            }}
                            className="mt-8 px-8 py-3 bg-primary hover:bg-primary/90 text-on-primary font-bold rounded-full text-sm transition-colors tracking-widest"
                        >
                            {t("back")}
                        </button>
                    </motion.div>
                ) : (
                    /* フォーム本体（ガラス風カード） */
                    <motion.form
                        key="contact-form"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onSubmit={handleSubmit}
                        onPaste={handlePaste}
                        className="space-y-8 bg-surface-container-lowest/40 backdrop-blur-md p-8 md:p-12 rounded-2xl border border-glass-edge/80 shadow-md shadow-outline-variant/30"
                    >
                        <input type="checkbox" name="botcheck" className="hidden" style={{ display: 'none' }} />

                        {/* === 企業向けの場合のみ「貴社名」と「ご担当者名」を表示 === */}
                        <AnimatePresence mode="wait">
                            {activeTab === "business" && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="space-y-8 overflow-hidden"
                                >
                                    {/* 貴社名 */}
                                    <div>
                                        <label htmlFor="company" className="block text-sm font-bold text-on-surface-variant mb-2">{t("company")} <span className="text-red-500 dark:text-red-400 ml-1 text-xs font-normal">{t("required")}</span></label>
                                        <input type="text" id="company" name="貴社名" required={activeTab === "business"} className="w-full px-4 py-3 bg-surface-container-lowest/50 border border-glass-edge/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-surface-container-lowest/80 transition-all" placeholder={t("companyPlaceholder")} />
                                    </div>

                                    {/* ご担当者名（企業向けでのみ表示） */}
                                    <div>
                                        <label htmlFor="name" className="block text-sm font-bold text-on-surface-variant mb-2">
                                            {t("person")} <span className="text-red-500 dark:text-red-400 ml-1 text-xs font-normal">{t("required")}</span>
                                        </label>
                                        <input type="text" id="name" name="ご担当者名" required={activeTab === "business"} className="w-full px-4 py-3 bg-surface-container-lowest/50 border border-glass-edge/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-surface-container-lowest/80 transition-all" placeholder={t("personPlaceholder")} />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* 共通項目：メールアドレス。企業向けは必須、利用者向けは返信を希望する人だけ */}
                        <div>
                            <label htmlFor="email" className="block text-sm font-bold text-on-surface-variant mb-2">
                                {t("email")}{" "}
                                {activeTab === "business" ? (
                                    <span className="text-red-500 dark:text-red-400 ml-1 text-xs font-normal">{t("required")}</span>
                                ) : (
                                    <span className="text-outline ml-1 text-xs font-normal">{t("emailOptional")}</span>
                                )}
                            </label>
                            <input type="email" id="email" name="メールアドレス" required={activeTab === "business"} className="w-full px-4 py-3 bg-surface-container-lowest/50 border border-glass-edge/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-surface-container-lowest/80 transition-all" placeholder={t("emailPlaceholder")} />
                        </div>

                        {/* お問い合わせ種別 */}
                        <div>
                            <label htmlFor="category" className="block text-sm font-bold text-on-surface-variant mb-2">{t("category")} <span className="text-red-500 dark:text-red-400 ml-1 text-xs font-normal">{t("required")}</span></label>
                            <select id="category" name="お問い合わせ種別" required defaultValue={searchParams.get("category") ?? ""} className="w-full px-4 py-3 bg-surface-container-lowest/50 border border-glass-edge/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-surface-container-lowest/80 transition-all appearance-none cursor-pointer">
                                <option value="" className="text-on-surface bg-surface-container-lowest">{t("categoryPlaceholder")}</option>
                                {activeTab === "user" ? (
                                    <>
                                        <option value="サービスの使い方について" className="text-on-surface bg-surface-container-lowest">{t("catUsage")}</option>
                                        <option value="不具合の報告" className="text-on-surface bg-surface-container-lowest">{t("catBug")}</option>
                                        <option value="子どもの安全に関する通報" className="text-on-surface bg-surface-container-lowest">{t("catSafety")}</option>
                                        <option value="ご意見・ご要望" className="text-on-surface bg-surface-container-lowest">{t("catFeedback")}</option>
                                        <option value="その他" className="text-on-surface bg-surface-container-lowest">{t("catOther")}</option>
                                    </>
                                ) : (
                                    <>
                                        <option value="協業・提携について" className="text-on-surface bg-surface-container-lowest">{t("catPartner")}</option>
                                        <option value="取材・メディア掲載について" className="text-on-surface bg-surface-container-lowest">{t("catPress")}</option>
                                        <option value="その他" className="text-on-surface bg-surface-container-lowest">{t("catOther")}</option>
                                    </>
                                )}
                            </select>
                        </div>

                        {/* 共通項目：お問い合わせ内容 */}
                        <div>
                            <label htmlFor="message" className="block text-sm font-bold text-on-surface-variant mb-2">{t("message")} <span className="text-red-500 dark:text-red-400 ml-1 text-xs font-normal">{t("required")}</span></label>
                            <textarea id="message" name="お問い合わせ内容" required rows={6} defaultValue={(searchParams.get("message") ?? "").slice(0, 1000)} className="w-full px-4 py-3 bg-surface-container-lowest/50 border border-glass-edge/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-surface-container-lowest/80 transition-all resize-none" placeholder={t("messagePlaceholder")}></textarea>
                        </div>

                        {/* 画像添付：ファイル選択・ドラッグ&ドロップ・クリップボード貼り付け(Ctrl+V)に対応 */}
                        <div>
                            <label className="block text-sm font-bold text-on-surface-variant mb-2">
                                {t("attach")} <span className="text-outline ml-1 text-xs font-normal">{t("attachNote", { max: MAX_ATTACHMENTS })}</span>
                            </label>
                            <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={handleDrop}
                                className="border-2 border-dashed border-outline/40 rounded-lg p-6 text-center bg-surface-container-lowest/30 hover:bg-surface-container-lowest/50 transition-colors"
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    className="hidden"
                                    onChange={(e) => {
                                        if (e.target.files) addAttachments(Array.from(e.target.files));
                                        e.target.value = "";
                                    }}
                                />
                                <p className="text-sm text-on-surface-subtle mb-3">
                                    {t("dropHint")}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="text-xs px-4 py-1.5 rounded-full border border-primary/50 text-primary-text hover:bg-primary-container/60 transition"
                                >
                                    {t("choose")}
                                </button>
                            </div>

                            {attachmentError && (
                                <p className="text-red-500 dark:text-red-400 text-xs mt-2">{attachmentError}</p>
                            )}

                            {previewUrls.length > 0 && (
                                <div className="flex gap-3 mt-4 flex-wrap">
                                    {previewUrls.map((url, index) => (
                                        <div key={url} className="relative w-20 h-20">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={url} alt="" className="w-20 h-20 object-cover rounded-lg border border-glass-edge/80" />
                                            <button
                                                type="button"
                                                onClick={() => removeAttachment(index)}
                                                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-on-surface text-surface text-xs flex items-center justify-center hover:bg-on-surface-variant"
                                                aria-label={t("removeAttachment")}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* 送信状況に応じたエラーメッセージ */}
                        {status === "error" && (
                            <p className="text-red-500 dark:text-red-400 text-sm font-bold text-center">
                                {t("sendError")}
                            </p>
                        )}

                        {/* 送信ボタン */}
                        <div className="pt-6 text-center">
                            <button
                                type="submit"
                                disabled={status === "submitting"}
                                className="w-full md:w-auto px-12 py-4 bg-primary hover:bg-primary/90 disabled:bg-outline text-on-primary font-bold rounded-full transition-colors tracking-widest disabled:cursor-not-allowed shadow-md"
                            >
                                {status === "submitting" ? t("sending") : t("send")}
                            </button>
                            {/* reCAPTCHAのバッジをglobals.cssで隠すので、代わりの表示が必須 */}
                            <p className="mt-4 text-xs text-outline">{t("recaptchaNote")}</p>
                        </div>
                    </motion.form>
                )}
            </AnimatePresence>
        </div>
    );
}
