import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@hci-nerdz/piles-controller',
    '@hci-nerdz/piles-core',
    '@hci-nerdz/piles-web-react',
    '@hci-nerdz/piles-web-vanilla',
  ],
};

export default nextConfig;
