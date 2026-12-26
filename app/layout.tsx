const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const metadata = {
  icons: { icon: basePath + "/favicon.png" },
  title: "ISEUL — Web Publisher",
  description: "이슬의 웹 퍼블리셔 포트폴리오",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="preload"
          href={basePath + "/fonts/PretendardVariable.woff2"}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        {["common", "main", "sub"].map((name) => (
          <link
            key={name}
            rel="stylesheet"
            href={basePath + "/lib/css/" + name + ".css"}
          />
        ))}
      </head>
      <body>{children}</body>
    </html>
  );
}
