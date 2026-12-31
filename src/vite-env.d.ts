/// <reference types="vite/client" />

/** The version in package.json, injected at build time. */
declare const __APP_VERSION__: string;
/** The repository's name (package.json), which every saved name starts with. */
declare const __SITE_NAME__: string;
// server:start
/** When this build was made, in milliseconds. */
declare const __BUILT_AT__: number;
/** The Worker's origin (package.json's `api`), or ''. */
declare const __API_ORIGIN__: string;
/** Whether the site has a privacy page of its own (package.json's `privacy`), or links to the shared one. */
declare const __OWN_PRIVACY__: boolean;
/** Whether the shared page is on the site's origin, and so can be read into a window. */
declare const __PRIVACY_IN_WINDOW__: boolean;
// server:end
