import type { APIRoute } from 'astro';
import { timingSafeEqual } from 'node:crypto';
import { readChatStorageConfig } from '../../../lib/chat-security';
import { privateChatJson, runRetention } from '../../../lib/chat-lifecycle';
import { readRetentionConfig } from '../../../lib/privacy-retention';
import { serverEnv } from '../../../lib/server-env';

// Invoked with POST by the scheduled workflow .github/workflows/retention.yml (inactive
// until its URL variable and secret exist) or explicitly from a reviewed job/CLI.
export const POST: APIRoute = async ({ request }) => {
  const secret = String(import.meta.env.RETENTION_CRON_SECRET || '');
  const supplied = request.headers.get('authorization') || '';
  if (!/^[a-f0-9]{64,128}$/i.test(secret)) return privateChatJson({ error: 'retention_unavailable' }, 503);
  if (!/^Bearer [a-f0-9]{64,128}$/i.test(supplied) || supplied.length !== secret.length + 7 || !timingSafeEqual(Buffer.from(supplied), Buffer.from(`Bearer ${secret}`))) return privateChatJson({ error: 'unauthorized' }, 401);
  if (new URL(request.url).search || request.headers.has('cookie') || request.headers.has('origin')) return privateChatJson({ error: 'invalid_request' }, 403);
  try {
    const config = readChatStorageConfig(serverEnv(), import.meta.env.PROD);
    if ([config.secret, config.serviceKey, config.apiKey, String(import.meta.env.DASHBOARD_SESSION_SECRET || '')].includes(secret)) return privateChatJson({ error: 'retention_unavailable' }, 503);
    const { deferred = false, ...counts } = await runRetention(config, readRetentionConfig(serverEnv()), request.signal);
    return privateChatJson({ completed: !deferred, deferred, counts, moreMayRemain: true });
  } catch { return privateChatJson({ error: 'retention_unavailable' }, 503); }
};
