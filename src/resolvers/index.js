import { createRoot as adHoc } from './ad-hoc.js';
import { createRoot as classBased } from './class-resolvers.js';
import { createRoot as dataloader, createLoaders } from './dataloader.js';
import { createRoot as spread } from './spread-resolvers.js';

const roots = { 'ad-hoc': adHoc, class: classBased, spread, dataloader };

/** The four resolver styles the PoC compares, selected by the `RESOLVER` setting. */
export const createRoot = (style) => roots[style]();

/** Per-request GraphQL context: a fresh set of loaders, so nothing is cached across requests. */
export const createContext = (upstream) => ({
  upstream,
  loaders: createLoaders(upstream),
});
