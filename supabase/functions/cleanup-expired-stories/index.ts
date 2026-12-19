import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async () => {
  const url = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(url, serviceKey);

  // 1. Move expired rows from family_stories -> storage_cleanup_queue
  const { data: expiredCount, error: rpcErr } = await supabase.rpc('purge_expired_stories');

  // 2. Delete queued Storage objects idempotently
  const { data: queued } = await supabase
    .from('storage_cleanup_queue')
    .select('id, bucket_id, storage_path')
    .is('processed_at', null)
    .limit(100);

  let removedObjects = 0;
  for (const job of queued || []) {
    try {
      const { error } = await supabase.storage.from(job.bucket_id).remove([job.storage_path]);
      if (!error) {
        removedObjects += 1;
        await supabase
          .from('storage_cleanup_queue')
          .update({ processed_at: new Date().toISOString() })
          .eq('id', job.id);
      }
    } catch {
      // Leave unprocessed for next retry run
    }
  }

  return new Response(
    JSON.stringify({
      ok: !rpcErr,
      expiredRowsPurged: expiredCount ?? 0,
      storageObjectsRemoved: removedObjects,
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
});
