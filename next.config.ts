import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // 14기 롤링페이퍼(정적 페이지, public/rolling/)를 /rolling 주소로 서빙
  async rewrites() {
    return [{ source: "/rolling", destination: "/rolling/index.html" }];
  },
};

export default nextConfig;
