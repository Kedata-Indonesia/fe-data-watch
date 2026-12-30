const withTranspileModules = require('next-transpile-modules')(['echarts', 'zrender']);

/** @type {import('next').NextConfig} */
const backendHost = process.env.BACKEND_INTERNAL_URL || 'localhost:8080';
const backendUrl = `http://${backendHost}`;

const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  transpilePackages: ['react-hotjar'],
  async rewrites() {
    return [
      { source: '/v1/:path*', destination: `${backendUrl}/v1/:path*` },
      { source: '/v2/:path*', destination: `${backendUrl}/v2/:path*` },
    ];
  },
};

module.exports = withTranspileModules(nextConfig);
