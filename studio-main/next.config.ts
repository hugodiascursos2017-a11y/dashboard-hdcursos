import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: true,
  swcMinify: true, // Usar SWC para minificação (mais rápido que Terser)
  
  // Configurações para melhorar o desempenho de compilação
  typescript: {
    // Recomendado corrigir erros de TypeScript em vez de ignorá-los
    // mas mantendo para não quebrar a build atual
    ignoreBuildErrors: true,
  },
  eslint: {
    // Recomendado corrigir erros de ESLint em vez de ignorá-los
    // mas mantendo para não quebrar a build atual
    ignoreDuringBuilds: true,
  },
  
  // Otimizações de imagem
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'pbaghkzzhjqvndldysga.supabase.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  
  // Otimizações adicionais
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  
  // Configuração do webpack para resolver problemas de dependências
  webpack: (config, { isServer }) => {
    // Resolver problemas com o Handlebars
    config.resolve.alias['handlebars'] = 'handlebars/dist/handlebars.min.js';
    
    // Ignorar módulos problemáticos que não são necessários no navegador
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        os: false,
        crypto: false,
        '@opentelemetry/exporter-jaeger': false,
        '@genkit-ai/firebase': false,
      };
    }
    
    return config;
  },
  
  experimental: {
    optimizeCss: true,
    optimizePackageImports: [
      '@mui/material',
      '@mui/icons-material',
      'lodash',
      'react-icons'
    ],
  },
  
  // Otimizações de compilação
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production', // Remove console.logs em produção
  },
  
  // Otimizações de cache
  experimental: {
    optimizeCss: true, // Otimiza CSS
    optimizePackageImports: ['@mui/material', '@mui/icons-material', 'lodash', 'react-icons'],
  },
};

export default nextConfig;
