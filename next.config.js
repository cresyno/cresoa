/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.BUILD_TARGET === 'mobile' ? 'export' : undefined,
  webpack: (config) => {
    if (process.env.BUILD_TARGET === 'mobile') {
      config.module.rules.push({
        test: /app\/api/,
        loader: 'ignore-loader',
      });
    }
    return config;
  },
};

module.exports = nextConfig;
