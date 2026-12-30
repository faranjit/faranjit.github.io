import { readFile } from "node:fs/promises";
import satori from "satori";
import sharp from "sharp";
import { site } from "./site";

const font = (weight: number) =>
  readFile(
    `node_modules/@fontsource/spline-sans-mono/files/spline-sans-mono-latin-${weight}-normal.woff`,
  );

const box = (style: object, children: unknown) => ({
  type: "div",
  props: { style: { display: "flex", ...style }, children },
});

export async function ogImage(
  title: string,
  tag?: { label: string; color: string },
) {
  const svg = await satori(
    box(
      {
        width: 1200,
        height: 630,
        boxSizing: "border-box",
        padding: 72,
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#fbfcfe",
        color: "#20242c",
      },
      [
        box(
          {},
          tag
            ? [
                box(
                  { padding: "8px 20px", background: tag.color, fontSize: 30 },
                  tag.label,
                ),
              ]
            : [],
        ),
        box(
          {
            fontSize: 68,
            fontWeight: 700,
            lineHeight: 1.2,
            letterSpacing: "-0.02em",
          },
          title,
        ),
        box(
          {
            paddingTop: 28,
            borderTop: "3px solid #20242c",
            fontSize: 30,
            justifyContent: "space-between",
          },
          [
            box({}, site.name),
            box({ color: "#5b6473" }, new URL(site.url).hostname),
          ],
        ),
      ],
    ) as any,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Mono", data: await font(400), weight: 400 },
        { name: "Mono", data: await font(700), weight: 700 },
      ],
    },
  );
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
