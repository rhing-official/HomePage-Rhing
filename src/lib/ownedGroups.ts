export interface OwnedGroup {
    id: string;
    name: string;
}

// 自分が入っている広場から、長を務めているものだけを残す。
// groups の読み取りは、firestore.rules が「本人が memberIds に含まれる」ことを要求する。そのため、取得は memberIds で絞り、長かどうかは、取った後でここで見る。
export function pickOwnedGroups(groups: { id: string; ownerId?: unknown; name?: unknown }[], uid: string): OwnedGroup[] {
    return groups
        .filter((g) => g.ownerId === uid)
        .map((g) => ({ id: g.id, name: typeof g.name === "string" && g.name.trim() !== "" ? g.name : "名称未設定" }));
}
