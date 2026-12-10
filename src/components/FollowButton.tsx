"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { auth, onAuthStateChanged, type User } from "@/lib/firebaseAuth";
import { isFollowing, followCreator, unfollowCreator } from "@/lib/follows";

type Status = "loading" | "following" | "not-following";

export default function FollowButton({ creatorId }: { creatorId: string }) {
    const t = useTranslations("followButton");
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [status, setStatus] = useState<Status>("loading");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => onAuthStateChanged(auth, (u) => {
        setUser(u);
        setAuthReady(true);
    }), []);

    useEffect(() => {
        if (!authReady) return;
        if (!user) {
            setStatus("not-following");
            return;
        }
        let cancelled = false;
        isFollowing(user.uid, creatorId).then((following) => {
            if (!cancelled) setStatus(following ? "following" : "not-following");
        });
        return () => {
            cancelled = true;
        };
    }, [authReady, user, creatorId]);

    const handleClick = async () => {
        if (!user) {
            router.push(`/login?redirect=${encodeURIComponent(`/daidai-yokocho/creator/${creatorId}`)}`);
            return;
        }
        setSubmitting(true);
        try {
            if (status === "following") {
                await unfollowCreator(user.uid, creatorId);
                setStatus("not-following");
            } else {
                await followCreator(user.uid, creatorId);
                setStatus("following");
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (!authReady || status === "loading") {
        return (
            <button disabled className="px-6 py-2 rounded-full bg-outline-variant text-outline cursor-not-allowed text-sm font-bold">
                {t("s001")}
            </button>
        );
    }

    return (
        <button
            onClick={handleClick}
            disabled={submitting}
            className={`px-6 py-2 rounded-full text-sm font-bold transition disabled:opacity-50 disabled:cursor-not-allowed ${
                status === "following"
                    ? "bg-surface-container-lowest/70 border border-primary/50 text-primary-text hover:bg-primary-container/60"
                    : "bg-primary text-on-primary hover:bg-primary/90 shadow"
            }`}
        >
            {status === "following" ? t("s002") : t("s003")}
        </button>
    );
}
