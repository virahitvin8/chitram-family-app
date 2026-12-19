import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { ensureAnonymousAuth, supabase } from '../lib/supabase';
import { getOrCreateDeviceId } from './profilePersistenceService';

let registeredOnce = false;

export async function registerDevicePushNotifications(onActionTap?: (data: Record<string, string>) => void): Promise<void> {
  if (!Capacitor.isNativePlatform() || registeredOnce) return;
  registeredOnce = true;

  try {
    const status = await PushNotifications.checkPermissions();
    let perm = status.receive;
    if (perm === 'prompt') {
      const req = await PushNotifications.requestPermissions();
      perm = req.receive;
    }
    if (perm !== 'granted') return;

    await PushNotifications.addListener('registration', async (token) => {
      const uid = await ensureAnonymousAuth();
      if (!uid || !token?.value) return;
      const platform = Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';
      await supabase.from('notification_tokens').upsert(
        {
          user_id: uid,
          platform,
          token: token.value,
          device_id: getOrCreateDeviceId(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,device_id' }
      );
    });

    await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      const data = (action.notification?.data || {}) as Record<string, string>;
      onActionTap?.(data);
    });

    await PushNotifications.register();
  } catch {
    // Firebase google-services.json / APNs entitlement may not yet be attached in dev builds
  }
}

export async function dispatchCallWakePush(input: {
  roomId: string;
  callId: string;
  callerName: string;
  mediaType: 'audio' | 'video';
}): Promise<void> {
  if (!input.roomId || input.roomId.startsWith('local_')) return;
  try {
    await supabase.functions.invoke('send-call-push', {
      body: input,
    });
  } catch {}
}
