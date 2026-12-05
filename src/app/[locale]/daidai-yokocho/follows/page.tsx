"use client";

import { Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { auth, onAuthStateChanged, type User } from "@/lib/firebaseAuth";
import { getFollowedCreatorIds, unfollowCreator } from "@/lib/follows";
import { getCreatorProfiles, type CreatorProfile } from "@/lib/creatorProfiles";
import { ListRowSkeleton } from "@/components/Skeleton";
import FindInYokochoLink from "@/components/daidai-yokocho/FindInYokochoLink";

const FOLLOWS_PATH = "/daidai-yokocho/follows";

export default function FollowedCreatorsPage() {
    const t = useTranslations("followsPage");
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [ready, setReady] = useState(false);
    const [creators, setCreators] = useState<CreatorProfile[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => onAuthStateChanged(auth, (u) => {
        setUser(u);
        setReady(true);
    }), []);

    useEffect(() => {
        if (ready && !user) {
            router.replace(`/login?redirect=${encodeURIComponent(FOLLOWS_PATH)}`);
        }
    }, [ready, user, router]);

    const reload = useCallback(async (uid: string) => {
        setLoading(true);
        try {
            const ids = await getFollowedCreatorIds(uid);
            const profiles = await getCreatorProfiles(ids);
            setCreators(ids.map((id) => profiles.get(id)).filter((p): p is CreatorProfile => !!p));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (user) reload(user.uid);
    }, [user, reload]);

    if (!ready || !user) return null;

    const handleUnfollow = async (creatorId: string) => {
        await unfollowCreator(user.uid, creatorId);
        setCreators((prev) => prev.filter((c) => c.userId !== creatorId));
    };

    return (
        <div className="w-full pb-24">
            <div className="container mx-auto px-6 pb-16 max-w-4xl">
                <h1 className="flex items-center gap-3 text-3xl font-bold tracking-widest text-on-surface mb-12">
                    <Users className="w-7 h-7 shrink-0" aria-hidden />
                    {t("s001")}
                </h1>

                {loading ? (
                    <ListRowSkeleton />
                ) : creators.length === 0 ? (
                    <div className="flex flex-col items-start gap-4">
                        <p className="text-outline text-sm">{t("s002")}</p>
                        <FindInYokochoLink />
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        {creators.map((creator) => (
                            <div
                                key={creator.userId}
                                className="bg-surface-container-lowest/40 backdrop-blur-md border border-glass-edge/80 shadow-sm rounded-2xl p-5 flex items-center justify-between gap-4"
                            >
                                <Link
                                    href={`/daidai-yokocho/creator/${creator.userId}`}
                                    className="flex items-center gap-3 min-w-0"
                                >
                                    {creator.iconUrl ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={creator.iconUrl}
                                            alt=""
                                            className="w-10 h-10 rounded-full object-cover border border-glass-edge/80 shrink-0"
                                        />
                                    ) : (
                                        <div className="w-10 h-10 rounded-full bg-outline-variant shrink-0" />
                                    )}
                                    <div className="min-w-0">
                                        <p className="font-bold text-on-surface truncate">
                                            {creator.nickname ?? (creator.rhingSeed && `@${creator.rhingSeed}`)}
                                        </p>
                                        {creator.nickname && creator.rhingSeed && (
                                            <p className="text-xs text-outline truncate">@{creator.rhingSeed}</p>
                                        )}
                                    </div>
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => handleUnfollow(creator.userId)}
                                    className="text-sm text-outline hover:text-red-600 transition-colors shrink-0"
                                >
                                    {t("s003")}
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
