import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://knxxy205.github.io',
  base: '/hermes-home-website/',
  trailingSlash: 'always',
  output: 'static',
  build: { inlineStylesheets: 'never' },
  security: {
    csp: { directives: ["default-src 'self'", "img-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "connect-src 'none'"] },
  },
  markdown: { syntaxHighlight: false },
  devToolbar: { enabled: false },
  vite: {
    server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/asset/*.jpg'] } },
  },
});
