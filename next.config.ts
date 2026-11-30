import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // 14기 롤링페이퍼(정적 페이지, public/recap/)를 /recap 주소로 서빙
  async rewrites() {
    return [{ source: "/recap", destination: "/recap/index.html" }];
  },
};

export default nextConfig;
