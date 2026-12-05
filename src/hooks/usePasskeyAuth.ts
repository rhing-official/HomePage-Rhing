"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { FirebaseError } from "firebase/app";
import { signInWithCustomToken } from "firebase/auth";
import { startRegistration, startAuthentication, WebAuthnError } from "@simplewebauthn/browser";
import { auth } from "@/lib/firebaseAuth";
import {
    beginPasskeyRegistration,
    finishPasskeyRegistration,
    beginPasskeyAuthentication,
    finishPasskeyAuthentication,
    beginPasskeyAuthenticationDiscoverable,
    finishPasskeyAuthenticationDiscoverable,
    beginPasskeyRecovery as beginPasskeyRecoveryCall,
    finishPasskeyRecovery as finishPasskeyRecoveryCall,
} from "@/lib/firebaseFunctions";

// DaiDai本体（passkey_recovery_dialog.dartの_errorMessageFor）と同じ
// エラーコード対応・文言を踏襲する。
function errorMessageFor(err: unknown, context: "recovery" | "auth", t: ReturnType<typeof useTranslations>): string {
    if (err instanceof FirebaseError) {
        switch (err.code) {
            case "functions/not-found":
                return t("s001");
            case "functions/failed-precondition":
                return t("s002");
            case "functions/resource-exhausted":
                return t("s003");
            case "functions/invalid-argument":
                return t("s004");
        }
    }
    if (err instanceof WebAuthnError || (err instanceof DOMException && err.name === "NotAllowedError")) {
        return t("s005");
    }
    return context === "recovery" ? t("s006") : t("s007");
}

export interface PasskeyRecoveryQuestions {
    recoveryId: string;
    questions: string[];
}

export function usePasskeyAuth() {
    const t = useTranslations("passkeyAuth");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const registerWithPasskey = async () => {
        setSubmitting(true);
        setError(null);
        try {
            const { challengeId, options } = await beginPasskeyRegistration();
            const attestationResponse = await startRegistration({ optionsJSON: options });
            const { customToken } = await finishPasskeyRegistration({ challengeId, attestationResponse });
            await signInWithCustomToken(auth, customToken);
        } catch (err) {
            setError(errorMessageFor(err, "auth", t));
            throw err;
        } finally {
            setSubmitting(false);
        }
    };

    const signInWithPasskey = async (rhingSeed: string) => {
        setSubmitting(true);
        setError(null);
        try {
            const { challengeId, options } = await beginPasskeyAuthentication({ rhingSeed });
            const assertionResponse = await startAuthentication({ optionsJSON: options });
            const { customToken } = await finishPasskeyAuthentication({ challengeId, assertionResponse });
            await signInWithCustomToken(auth, customToken);
        } catch (err) {
            setError(errorMessageFor(err, "auth", t));
            throw err;
        } finally {
            setSubmitting(false);
        }
    };

    // Rhing Seedなしでログインする。ブラウザが保存済みのパスキーの候補を出す。
    // 候補を選ばずに閉じた場合・失敗した場合は、エラーを出さずfalseを返し、
    // 呼び出し側でRhing Seed入力にフォールバックする。
    const signInWithDiscoverablePasskey = async (): Promise<boolean> => {
        setSubmitting(true);
        setError(null);
        try {
            const { challengeId, options } = await beginPasskeyAuthenticationDiscoverable();
            const assertionResponse = await startAuthentication({ optionsJSON: options });
            const { customToken } = await finishPasskeyAuthenticationDiscoverable({ challengeId, assertionResponse });
            await signInWithCustomToken(auth, customToken);
            return true;
        } catch {
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const beginRecovery = async (rhingSeed: string): Promise<PasskeyRecoveryQuestions | null> => {
        setSubmitting(true);
        setError(null);
        try {
            return await beginPasskeyRecoveryCall({ rhingSeed });
        } catch (err) {
            setError(errorMessageFor(err, "recovery", t));
            return null;
        } finally {
            setSubmitting(false);
        }
    };

    const submitRecoveryAnswers = async (recoveryId: string, answers: string[]): Promise<boolean> => {
        setSubmitting(true);
        setError(null);
        try {
            const { customToken } = await finishPasskeyRecoveryCall({ recoveryId, answers });
            await signInWithCustomToken(auth, customToken);
            return true;
        } catch (err) {
            setError(errorMessageFor(err, "recovery", t));
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    return {
        submitting,
        error,
        setError,
        registerWithPasskey,
        signInWithPasskey,
        signInWithDiscoverablePasskey,
        beginRecovery,
        submitRecoveryAnswers,
    };
}
