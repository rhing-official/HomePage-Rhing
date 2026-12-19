// お問い合わせフォームの宛先の種類。URLは /contact/user（利用者）と /contact/business（企業）。
// 旧URLの /contact/personal と、/contact?type=user・?type=business も、同じ種類へ解決する。
export const CONTACT_TYPES = ["user", "business"] as const;
export type ContactType = (typeof CONTACT_TYPES)[number];

export function isContactType(value: string): value is ContactType {
    return (CONTACT_TYPES as readonly string[]).includes(value);
}

/** 旧クエリの値（user・business）と、旧パスの personal を、種類へ直す。未知の値は null */
export function contactTypeFromQuery(value: string | null): ContactType | null {
    if (value === "business") return "business";
    if (value === "user" || value === "personal") return "user";
    return null;
}

/** 今のパスの /contact 以降を、種類のパスへ差し替える。ロケール接頭辞とクエリは保つ */
export function contactPathFor(pathname: string, type: ContactType): string {
    return pathname.replace(/\/contact(\/[^/]+)?\/?$/, `/contact/${type}`);
}
