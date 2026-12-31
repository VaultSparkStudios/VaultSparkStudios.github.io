// Restricted release entrypoint. No account mutation or processor code is bundled.
import { createStatusHandler } from './status-handler.mjs';

Deno.serve(createStatusHandler({
  base: Deno.env.get('SUPABASE_URL'),
  serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
}));
