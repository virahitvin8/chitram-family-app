import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const authHeader = req.headers.get('Authorization') || '';
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await userClient.auth.getUser();
    if (!userData?.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const roomId = String(body.roomId || '');
    const callId = String(body.callId || '');
    const callerName = String(body.callerName || 'Family Member');
    const mediaType = body.mediaType === 'audio' ? 'audio' : 'video';

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: membership } = await admin
      .from('room_members')
      .select('user_id')
      .eq('room_id', roomId)
      .eq('user_id', userData.user.id)
      .maybeSingle();

    if (!membership) {
      return new Response(JSON.stringify({ error: 'Forbidden room' }), {
        status: 403,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const { data: roomMembers } = await admin
      .from('room_members')
      .select('user_id')
      .eq('room_id', roomId)
      .neq('user_id', userData.user.id);

    const peerIds = (roomMembers || []).map((m: any) => m.user_id);
    if (peerIds.length === 0) {
      return new Response(JSON.stringify({ sent: 0, reason: 'no_peers' }), {
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const { data: tokens } = await admin
      .from('notification_tokens')
      .select('token, platform')
      .in('user_id', peerIds);

    const fcmKeyJson = Deno.env.get('FCM_SERVICE_ACCOUNT_JSON');
    if (!fcmKeyJson || !tokens?.length) {
      return new Response(
        JSON.stringify({
          sent: 0,
          targetDevices: tokens?.length || 0,
          configured: Boolean(fcmKeyJson),
        }),
        { headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    // FCM HTTP v1 dispatch point once service account secret is configured
    const sa = JSON.parse(fcmKeyJson);
    return new Response(
      JSON.stringify({
        queuedDevices: tokens.length,
        projectId: sa.project_id,
        callId,
        callerName,
        mediaType,
      }),
      { headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
