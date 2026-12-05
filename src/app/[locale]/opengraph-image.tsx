import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

// リンクのプレビューに出す画像。ロゴを中央に置いた、1200x630
export const alt = "Rhing";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
    const svg = await readFile(path.join(process.cwd(), "public", "Rhing logo.svg"));
    const logo = `data:image/svg+xml;base64,${svg.toString("base64")}`;
    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#f6f3f1",
                }}
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logo} width={960} height={360} alt="" />
            </div>
        ),
        size,
    );
}
