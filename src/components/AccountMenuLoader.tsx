"use client";

import dynamic from "next/dynamic";

// アカウントのメニューは、全てのページに有る。Firebase の認証とデータベースを、最初の表示の重さに入れないよう、描画の後で読み込む。
const DaidaiYokochoMenu = dynamic(() => import("@/components/daidai-yokocho/DaidaiYokochoMenu"), { ssr: false });

export default function AccountMenuLoader() {
    return <DaidaiYokochoMenu />;
}
