import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://digest.joaostoll.com',
  output: 'server',
  trailingSlash: 'never',
  adapter: cloudflare(),
});
