import type { Platform } from '../../shared/types.ts';
import { connectKick } from '../kick/source.ts';
import { connectTwitch } from '../twitch/source.ts';
import { connectYouTube } from '../youtube/source.ts';
import { createRelay, type Listener } from './relay.ts';
import type { Source } from './source.ts';

/** Every platform's connector. A new platform is added here (and in shared/platforms.ts). */
const SOURCES: Record<Platform, Source> = { twitch: connectTwitch, youtube: connectYouTube, kick: connectKick };

// Kept on globalThis so dev-server reloads don't open second connections.
const g = globalThis as unknown as { __join?: (platform: Platform, channel: string, listener: Listener) => () => void };
export const join = (g.__join ??= createRelay(SOURCES));
