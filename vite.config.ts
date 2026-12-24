import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** `connect-src 'none'` makes the browser itself enforce that pasted code is never sent anywhere. */
const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "worker-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

/**
 * A sandboxed preview frame has no address of its own, so 'self' would block the whole site there.
 * The policy is therefore set by the first script on the page, everywhere except in such a frame.
 */
const SET_POLICY = `if (self.origin !== 'null') { const policy = document.createElement('meta'); policy.httpEquiv = 'Content-Security-Policy'; policy.content = ${JSON.stringify(POLICY)}; document.head.prepend(policy); }`;

const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'script', children: SET_POLICY, injectTo: 'head-prepend' }],
};

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), contentSecurityPolicy],
  build: { assetsInlineLimit: 0, modulePreload: { polyfill: false } },
});
