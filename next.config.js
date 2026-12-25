const isMobile = process.env.BUILD_TARGET === 'mobile';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: isMobile ? 'export' : undefined,
  ...(isMobile ? {} : {
    async headers() {
      return [
        {
          source: '/api/:path*',
          headers: [
            { key: 'Access-Control-Allow-Origin', value: 'https://localhost' },
            { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,PATCH,DELETE,OPTIONS' },
            { key: 'Access-Control-Allow-Headers', value: 'Authorization,Content-Type' },
            { key: 'Access-Control-Max-Age', value: '86400' },
          ],
        },
      ];
    },
  }),
  webpack: (config) => {
    if (isMobile) {
      config.module.rules.push({
        test: /app\/api/,
        loader: 'ignore-loader',
      });
    }
    return config;
  },
};

module.exports = nextConfig;
