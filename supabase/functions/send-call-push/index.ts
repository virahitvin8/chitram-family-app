import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const cleaned = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

async function getFcmAccessToken(sa: { client_email: string; private_key: string }): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const signingInput = `${header}.${claimSet}`;
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );
  const jwt = `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`Google OAuth2 failed (${tokenRes.status}): ${await tokenRes.text()}`);
  }
  const tokenJson = await tokenRes.json();
  return String(tokenJson.access_token || '');
}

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

    const sa = JSON.parse(fcmKeyJson);
    const accessToken = await getFcmAccessToken(sa);
    const results = await Promise.allSettled(
      tokens.map(async (row: any) => {
        const res = await fetch(
          `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              message: {
                token: row.token,
                notification: {
                  title: `${callerName} (${mediaType === 'audio' ? 'Voice Call' : 'Video Call'})`,
                  body: 'Tap to answer FamilyPlayer call',
                },
                data: {
                  type: 'incoming_call',
                  roomId,
                  callId,
                  callerName,
                  mediaType,
                },
                android: {
                  priority: 'high',
                  ttl: '35s',
                },
                apns: {
                  headers: { 'apns-priority': '10' },
                },
              },
            }),
          }
        );
        if (!res.ok) {
          throw new Error(`FCM ${res.status}: ${await res.text()}`);
        }
        return true;
      })
    );

    const sentCount = results.filter((r) => r.status === 'fulfilled').length;
    return new Response(
      JSON.stringify({
        sent: sentCount,
        targetDevices: tokens.length,
        projectId: sa.project_id,
        callId,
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
