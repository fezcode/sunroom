// Where the docs and registry are published. A build can point elsewhere with
// VITE_SITE_URL (e.g. a local preview).
export const SITE = (import.meta.env.VITE_SITE_URL || 'https://fezcode.com/sunroom').replace(/\/$/, '');
export const REGISTRY = `${SITE}/r`;
/** The CLI's npm package. */
export const CLI = 'sunroom';
export const REPO = 'https://github.com/fezcode/sunroom';
declare const __SUNROOM_CLI_VERSION__: string;
/** The CLI's npm version (set by vite.config.ts from package.json). */
export const CLI_VERSION: string = __SUNROOM_CLI_VERSION__;
