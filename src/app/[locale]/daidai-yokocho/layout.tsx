import CartProvider from "@/components/CartProvider";
import YokochoQuickIcons from "@/components/daidai-yokocho/YokochoQuickIcons";

export default function DaidaiYokochoLayout({ children }: { children: React.ReactNode }) {
    return (
        // カート（Firestoreの監視）は、トップとdaidai横丁の中だけで読み込む。
        // アカウントのメニュー本体は、全てのページに有り（ルートのレイアウト）、お気に入りとカートのチップだけを、ここから入れる
        <CartProvider>
            {children}
            <YokochoQuickIcons />
        </CartProvider>
    );
}
