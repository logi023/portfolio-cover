import { networkInterfaces } from "node:os";

// 같은 네트워크에서 모바일 화면 확인
const localAddresses = Object.values(networkInterfaces())
  .flat()
  .filter((item) => item?.family === "IPv4" && !item.internal)
  .map((item) => item.address);

export default {
  allowedDevOrigins: localAddresses,
  output: "export",
  trailingSlash: true,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  devIndicators: false,
};
