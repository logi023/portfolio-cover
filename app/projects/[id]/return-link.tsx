"use client";
export default function ReturnLink({ children }: { children: string }) {
  const home = (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/";
  // 목록에서 들어온 경우 이전 스크롤 위치로 복귀
  return (
    <a
      className="return"
      href={home + "#projects"}
      onClick={(e) => {
        if (
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          !document.referrer
        )
          return;
        const from = new URL(document.referrer);
        if (
          from.origin === location.origin &&
          from.pathname === home &&
          history.length > 1
        ) {
          e.preventDefault();
          history.back();
        }
      }}
    >
      {children}
    </a>
  );
}
