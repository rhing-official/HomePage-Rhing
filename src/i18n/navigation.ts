import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// next/link・next/navigation の代わりに、これを使う。言語の接頭辞を自動で付ける。
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
