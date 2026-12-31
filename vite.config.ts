import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { CARD, CARD_SIZE, readBrand } from './scripts/brandFacts.ts';
import { hostingOf, project } from './scripts/project.ts';
// server:start
import { privacyOf } from './scripts/project.ts';
import { serverOrigin } from './shared/origin.ts';
import { SHARED_PRIVACY } from './shared/privacy.ts';
// server:end

const facts = project();
const { name, version, homepage } = facts;

/** The outside hosts the page may talk to: none, or the Worker alone. */
const HOSTS: string[] = [];
// server:start
// The Worker's origin: package.json's `api`, empty until the server is first deployed, or
// API_URL for a build against another one (the browser test's local Worker).
const API_ORIGIN = serverOrigin(process.env.API_URL ?? facts.api) ?? '';
if (facts.api && !API_ORIGIN)
  throw new Error('package.json: api must be an https address or empty');
if (API_ORIGIN) HOSTS.push(API_ORIGIN);
// PRIVACY is for the browser test, which looks at both.
const OWN_PRIVACY = privacyOf(process.env.PRIVACY ?? facts.privacy) === 'own';
// server:end

/**
 * What the built page may load and run. GitHub Pages cannot send headers, so the policy is
 * a <meta> tag (which cannot carry frame-ancestors); on Cloudflare it is a header too, below. Everything comes from the site itself;
 * no inline script, no plugin, no form. React sets styles through the CSSOM, which
 * `style-src 'self'` allows. Trusted Types make any write of HTML from script fail.
 * Only in the build: the dev server injects inline scripts of its own.
 * A new outside host needs a reason here and a line in SECURITY.md.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  ["connect-src 'self'", ...HOSTS].join(' '),
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
  "require-trusted-types-for 'script'",
  "trusted-types 'none'",
].join('; ');

/**
 * What Cloudflare sends with every file, for a site it serves (hosting/): the same policy with what
 * a page cannot say of itself, that no other page may frame it. Files named by their content never
 * change.
 */
export const securityHeadersFile = () => `/*
  Content-Security-Policy: ${CONTENT_SECURITY_POLICY}; frame-ancestors 'none'
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Strict-Transport-Security: max-age=31536000
  Cross-Origin-Opener-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;

function securityMeta(): Plugin {
  return {
    name: 'security-meta',
    apply: 'build',
    generateBundle() {
      if (hostingOf(homepage) === 'cloudflare')
        this.emitFile({ type: 'asset', fileName: '_headers', source: securityHeadersFile() });
    },
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
        injectTo: 'head-prepend',
      },
      {
        tag: 'meta',
        attrs: { name: 'referrer', content: 'no-referrer' },
        injectTo: 'head-prepend',
      },
    ],
  };
}

/**
 * Sets the theme before the first paint. The script reads the site's own saved name from the
 * tag (src/saved.ts), so it never has to be written twice.
 */
function themeInit(): Plugin {
  return {
    name: 'theme-init',
    transformIndexHtml: () => [
      {
        tag: 'script',
        attrs: { src: `${BASE}theme-init.js`, 'data-saved': `${name}:theme` },
        injectTo: 'head',
      },
    ],
  };
}

/**
 * The page's name, description, icons and link card: what a browser tab, a home screen and
 * a chat (WhatsApp, Telegram and the like) show for the site's address. All from the brand's
 * facts (scripts/brandFacts.ts); the card itself is drawn by scripts/brand.ts. The card's
 * address must be absolute, so it comes from package.json's homepage.
 */
function brandMeta(): Plugin {
  const brand = readBrand();
  const meta = (attrs: Record<string, string>) => ({
    tag: 'meta',
    attrs,
    injectTo: 'head' as const,
  });
  const link = (attrs: Record<string, string>) => ({
    tag: 'link',
    attrs,
    injectTo: 'head' as const,
  });
  return {
    name: 'brand-meta',
    transformIndexHtml: (html) => ({
      html: html.replace(/<title>[^<]*<\/title>/, ''),
      tags: [
        { tag: 'title', children: brand.name, injectTo: 'head' },
        meta({ name: 'description', content: brand.tagline }),
        meta({ name: 'theme-color', content: brand.ink }),
        link({ rel: 'icon', type: 'image/svg+xml', href: `${BASE}favicon.svg` }),
        link({ rel: 'apple-touch-icon', href: `${BASE}apple-touch-icon.png` }),
        link({ rel: 'manifest', href: `${BASE}manifest.webmanifest` }),
        meta({ property: 'og:type', content: 'website' }),
        meta({ property: 'og:site_name', content: brand.name }),
        meta({ property: 'og:title', content: brand.name }),
        meta({ property: 'og:description', content: brand.tagline }),
        meta({ property: 'og:url', content: `${brand.homepage}/` }),
        meta({ property: 'og:locale', content: brand.locale }),
        meta({ property: 'og:image', content: `${brand.homepage}/${CARD}` }),
        meta({ property: 'og:image:width', content: String(CARD_SIZE.width) }),
        meta({ property: 'og:image:height', content: String(CARD_SIZE.height) }),
        meta({ property: 'og:image:alt', content: `${brand.name}: ${brand.tagline}` }),
        meta({ name: 'twitter:card', content: 'summary_large_image' }),
      ],
    }),
  };
}

// GitHub Pages serves a project site at /<repository>/, and Cloudflare at the top of its address.
export const basePath = (address: string) => `${new URL(address).pathname.replace(/\/$/, '')}/`;
const BASE = basePath(homepage);

export default defineConfig({
  plugins: [react(), themeInit(), securityMeta(), brandMeta()],
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __SITE_NAME__: JSON.stringify(name),
    // server:start
    __BUILT_AT__: String(Date.now()),
    __API_ORIGIN__: JSON.stringify(API_ORIGIN),
    __OWN_PRIVACY__: String(OWN_PRIVACY),
    __PRIVACY_IN_WINDOW__: String(new URL(homepage).origin === new URL(SHARED_PRIVACY).origin),
    // server:end
  },
  base: BASE,
  test: {
    environment: 'node',
  },
});
