/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/cards',
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ['@base-ui/react', 'radix-ui', 'lucide-react'],
  },
};

export default nextConfig;
