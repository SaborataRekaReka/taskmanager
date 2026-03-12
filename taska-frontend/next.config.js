/** @type {import('next').NextConfig} */
const nextConfig = {
  // Если файл уже существует, добавляем только секцию rewrites
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:3001/:path*', // Проксируем на бэкенд
      },
    ];
  },
}

module.exports = nextConfig
