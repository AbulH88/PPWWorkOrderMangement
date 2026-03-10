import type { NextConfig } from "next";

const defaultApiServerUrl =
  process.env.NODE_ENV === "production"
    ? "http://backend:5000"
    : "http://localhost:5000";

const apiServerUrl = process.env.API_SERVER_URL || defaultApiServerUrl;

const nextConfig: NextConfig = {
  /* config options here */
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiServerUrl}/api/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${apiServerUrl}/uploads/:path*`,
      },
    ];
  },
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });
    return config;
  },
    
    turbopack: {
      rules: {
        '*.svg': {
          loaders: ['@svgr/webpack'],
          as: '*.js',
        },
      },
    },
  
};

export default nextConfig;
