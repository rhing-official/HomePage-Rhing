import { collection, doc, getDocs, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { pickOwnedGroups, type OwnedGroup } from "@/lib/ownedGroups";

// 長を務めている広場。DaiDaiアプリ（settings_tab.dart）と同じく、自分が入っている広場を取り、長かどうかは、取った後で見る。
// firestore.rulesの groups 読み取り規則は「本人が memberIds に含まれる」ことを要求する。Firestore は、クエリが規則を必ず満たすかを、
// データを見ずに判定するので、ownerId だけで絞ると、長を務める広場が無くても、権限エラーになる（2026-12-05）。
export async function fetchOwnedGroups(uid: string): Promise<OwnedGroup[]> {
    const snapshot = await getDocs(query(collection(db, "groups"), where("memberIds", "array-contains", uid)));
    return pickOwnedGroups(
        snapshot.docs.map((d) => ({ id: d.id, ownerId: d.get("ownerId"), name: d.get("name") })),
        uid,
    );
}

export async function hasOwnedGroups(uid: string): Promise<boolean> {
    return (await fetchOwnedGroups(uid)).length > 0;
}

// DaiDaiアプリのUserRepository.requestAccountDeletionと同じFirestore直接更新
// （users/{uid}のupdateはfirestore.rulesで本人のみ許可されている）。
// 30日間操作が無ければCloud Functionsの定期処理がサーバーから完全削除する。
export async function requestAccountDeletion(uid: string): Promise<void> {
    await updateDoc(doc(db, "users", uid), {
        accountStatus: "pendingDeletion",
        deletionRequestedAt: serverTimestamp(),
    });
}
