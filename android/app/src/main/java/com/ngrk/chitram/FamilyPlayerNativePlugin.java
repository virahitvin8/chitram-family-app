package com.ngrk.chitram;

import android.Manifest;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.Locale;

@CapacitorPlugin(
    name = "FamilyPlayerNative",
    permissions = {
        @Permission(
            alias = "media",
            strings = {
                Manifest.permission.CAMERA,
                Manifest.permission.RECORD_AUDIO
            }
        ),
        @Permission(
            alias = "location",
            strings = {
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION
            }
        )
    }
)
public class FamilyPlayerNativePlugin extends Plugin {

    private static boolean isAllowedHttpUrl(String raw) {
        if (raw == null || raw.trim().isEmpty()) return false;
        Uri u = Uri.parse(raw.trim());
        String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase(Locale.US);
        return ("http".equals(scheme) || "https".equals(scheme)) && u.getHost() != null;
    }

    @PluginMethod
    public void getNativeInfo(PluginCall call) {
        JSObject ret = new JSObject();
        String pkgName = getContext().getPackageName();
        String verName = "3.1.0";
        long verCode = 4L;
        try {
            android.content.pm.PackageInfo pInfo = getContext().getPackageManager().getPackageInfo(pkgName, 0);
            if (pInfo.versionName != null) verName = pInfo.versionName;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                verCode = pInfo.getLongVersionCode();
            } else {
                @SuppressWarnings("deprecation")
                int vc = pInfo.versionCode;
                verCode = vc;
            }
        } catch (Exception ignored) {}
        ret.put("versionName", verName);
        ret.put("versionCode", verCode);
        ret.put("applicationId", pkgName);
        ret.put("cameraGranted", hasAndroidPerm(Manifest.permission.CAMERA));
        ret.put("microphoneGranted", hasAndroidPerm(Manifest.permission.RECORD_AUDIO));
        ret.put("locationGranted",
            hasAndroidPerm(Manifest.permission.ACCESS_FINE_LOCATION)
                || hasAndroidPerm(Manifest.permission.ACCESS_COARSE_LOCATION));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ret.put("notificationsGranted", hasAndroidPerm(Manifest.permission.POST_NOTIFICATIONS));
        } else {
            ret.put("notificationsGranted", true);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void getResilienceCapabilities(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        boolean ble = pm.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE);
        boolean wifiDirect = pm.hasSystemFeature(PackageManager.FEATURE_WIFI_DIRECT);
        boolean wifiAware = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            && pm.hasSystemFeature(PackageManager.FEATURE_WIFI_AWARE);
        boolean gnss = pm.hasSystemFeature(PackageManager.FEATURE_LOCATION_GPS);

        JSObject ret = new JSObject();
        ret.put("androidApiLevel", Build.VERSION.SDK_INT);
        ret.put("bleSupported", ble);
        ret.put("wifiDirectSupported", wifiDirect);
        ret.put("wifiAwareSupported", wifiAware);
        ret.put("gnssSupported", gnss);
        call.resolve(ret);
    }

    private boolean hasAndroidPerm(String perm) {
        return ContextCompat.checkSelfPermission(getContext(), perm) == PackageManager.PERMISSION_GRANTED;
    }

    @PluginMethod
    public void requestMediaPermissions(PluginCall call) {
        if (getPermissionState("media") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            ret.put("cameraGranted", true);
            ret.put("microphoneGranted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("media", call, "onMediaPermResult");
    }

    @PermissionCallback
    private void onMediaPermResult(PluginCall call) {
        boolean cam = hasAndroidPerm(Manifest.permission.CAMERA);
        boolean mic = hasAndroidPerm(Manifest.permission.RECORD_AUDIO);
        JSObject ret = new JSObject();
        ret.put("granted", cam && mic);
        ret.put("cameraGranted", cam);
        ret.put("microphoneGranted", mic);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestLocationPermissions(PluginCall call) {
        if (getPermissionState("location") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("location", call, "onLocationPermResult");
    }

    @PermissionCallback
    private void onLocationPermResult(PluginCall call) {
        boolean granted = hasAndroidPerm(Manifest.permission.ACCESS_FINE_LOCATION)
            || hasAndroidPerm(Manifest.permission.ACCESS_COARSE_LOCATION);
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void openExternalPlayer(PluginCall call) {
        String url = call.getString("url");
        String packageName = call.getString("packageName");
        if (!isAllowedHttpUrl(url)) {
            call.reject("Only valid http:// or https:// URLs can be handed to external apps.");
            return;
        }

        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(Uri.parse(url.trim()), "video/*");
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (packageName != null && !packageName.trim().isEmpty()) {
            intent.setPackage(packageName.trim());
        }

        PackageManager pm = getContext().getPackageManager();
        if (intent.resolveActivity(pm) == null) {
            // If specific package (e.g. VLC) wasn't installed, tell JS honestly
            JSObject res = new JSObject();
            res.put("opened", false);
            res.put("reason", (packageName != null && !packageName.trim().isEmpty())
                ? "target_app_not_installed"
                : "no_compatible_player");
            call.resolve(res);
            return;
        }

        try {
            getActivity().startActivity(intent);
            JSObject res = new JSObject();
            res.put("opened", true);
            call.resolve(res);
        } catch (Exception ex) {
            JSObject res = new JSObject();
            res.put("opened", false);
            res.put("reason", ex.getMessage());
            call.resolve(res);
        }
    }

    @PluginMethod
    public void playNativeVideo(PluginCall call) {
        String url = call.getString("url");
        String title = call.getString("title", "FamilyPlayer");
        Long boxedStart = call.getLong("startPositionMs", 0L);
        long startMs = boxedStart != null ? boxedStart : 0L;

        if (!isAllowedHttpUrl(url)) {
            call.reject("Only valid http:// or https:// stream URLs are supported.");
            return;
        }

        Intent intent = new Intent(getContext(), NativePlayerActivity.class);
        intent.putExtra(NativePlayerActivity.EXTRA_URL, url.trim());
        intent.putExtra(NativePlayerActivity.EXTRA_TITLE, title);
        intent.putExtra(NativePlayerActivity.EXTRA_START_MS, startMs);
        startActivityForResult(call, intent, "onNativePlayerResult");
    }

    @ActivityCallback
    private void onNativePlayerResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject res = new JSObject();
        Intent data = result.getData();
        if (data != null && result.getResultCode() == Activity.RESULT_OK) {
            res.put("positionMs", data.getLongExtra(NativePlayerActivity.EXTRA_POSITION_MS, 0L));
            res.put("durationMs", data.getLongExtra(NativePlayerActivity.EXTRA_DURATION_MS, 0L));
            res.put("error", data.getStringExtra(NativePlayerActivity.EXTRA_ERROR));
        } else {
            res.put("positionMs", 0L);
            res.put("durationMs", 0L);
        }
        call.resolve(res);
    }

    @PluginMethod
    public void downloadVerifiedFile(PluginCall call) {
        String url = call.getString("url");
        String fileName = call.getString("fileName", "familyplayer-video.mp4");
        if (!isAllowedHttpUrl(url)) {
            call.reject("Only valid http:// or https:// download URLs are supported.");
            return;
        }

        String safeName = fileName.replaceAll("[^A-Za-z0-9._-]", "_");
        DownloadManager dm = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        if (dm == null) {
            call.reject("Android DownloadManager unavailable.");
            return;
        }

        DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url.trim()));
        req.setTitle(safeName);
        req.setDescription("Downloading to FamilyPlayer Downloads");
        req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
        req.setAllowedOverMetered(true);
        req.setAllowedOverRoaming(true);
        req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "FamilyPlayer/" + safeName);

        final long downloadId = dm.enqueue(req);
        BroadcastReceiver receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                long finishedId = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L);
                if (finishedId != downloadId) return;
                try {
                    getContext().unregisterReceiver(this);
                } catch (Exception ignored) {}

                DownloadManager.Query q = new DownloadManager.Query();
                q.setFilterById(downloadId);
                try (Cursor c = dm.query(q)) {
                    if (c != null && c.moveToFirst()) {
                        int status = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                        long bytes = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                        long total = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                        String uri = c.getString(c.getColumnIndexOrThrow(DownloadManager.COLUMN_LOCAL_URI));
                        int reason = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON));
                        if (status == DownloadManager.STATUS_SUCCESSFUL && bytes > 0) {
                            JSObject out = new JSObject();
                            out.put("verified", true);
                            out.put("bytes", bytes);
                            out.put("totalBytes", total);
                            out.put("localUri", uri);
                            call.resolve(out);
                            return;
                        }
                        call.reject("Download failed or produced empty file (reason code " + reason + ").");
                        return;
                    }
                    call.reject("Download entry disappeared before verification.");
                } catch (Exception ex) {
                    call.reject("Download verification failed: " + ex.getMessage());
                }
            }
        };

        IntentFilter filter = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getContext().registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED);
        } else {
            getContext().registerReceiver(receiver, filter);
        }
    }
}
