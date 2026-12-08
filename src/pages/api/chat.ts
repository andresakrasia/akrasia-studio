import type { APIRoute } from 'astro';
import { createChatHandler } from '../../lib/chat-handler';
import { readChatConfig } from '../../lib/chat-security';
import { openRouterProvider } from '../../lib/chat-provider';
import { saveChatEffects } from '../../lib/chat-effects';
import { serverEnv } from '../../lib/server-env';

const handler = createChatHandler({
  config: () => readChatConfig(serverEnv(), import.meta.env.PROD, false),
  provider: openRouterProvider,
  effects: saveChatEffects,
});

export const POST: APIRoute = context => handler({
  request: context.request,
  // Access Astro's socket address only locally; in production the IP comes from Railway's X-Real-IP.
  clientAddress: import.meta.env.PROD ? undefined : context.clientAddress,
});
