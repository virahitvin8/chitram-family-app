package com.ngrk.chitram;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.media3.common.MediaItem;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector;
import androidx.media3.ui.PlayerView;

public class NativePlayerActivity extends AppCompatActivity {
    public static final String EXTRA_URL = "fp_url";
    public static final String EXTRA_TITLE = "fp_title";
    public static final String EXTRA_START_MS = "fp_start_ms";
    public static final String EXTRA_POSITION_MS = "fp_position_ms";
    public static final String EXTRA_DURATION_MS = "fp_duration_ms";
    public static final String EXTRA_ERROR = "fp_error";

    private ExoPlayer player;
    private PlayerView playerView;
    private String lastError;
    private boolean landscape = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        String url = getIntent().getStringExtra(EXTRA_URL);
        String title = getIntent().getStringExtra(EXTRA_TITLE);
        long startMs = getIntent().getLongExtra(EXTRA_START_MS, 0L);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);

        playerView = new PlayerView(this);
        playerView.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));
        playerView.setUseController(true);
        playerView.setShowBuffering(PlayerView.SHOW_BUFFERING_WHEN_PLAYING);
        root.addView(playerView);

        // Top overlay bar (Back + Title + Rotate)
        LinearLayout topBar = new LinearLayout(this);
        topBar.setOrientation(LinearLayout.HORIZONTAL);
        topBar.setGravity(Gravity.CENTER_VERTICAL);
        topBar.setBackgroundColor(0x990C291B);
        topBar.setPadding(24, 24, 24, 24);

        TextView backBtn = new TextView(this);
        backBtn.setText("← Back");
        backBtn.setTextColor(Color.WHITE);
        backBtn.setTextSize(16f);
        backBtn.setPadding(20, 14, 24, 14);
        backBtn.setOnClickListener(v -> finishWithResult());
        topBar.addView(backBtn);

        TextView titleView = new TextView(this);
        titleView.setText(title != null ? title : "FamilyPlayer");
        titleView.setTextColor(Color.WHITE);
        titleView.setTextSize(16f);
        titleView.setMaxLines(1);
        LinearLayout.LayoutParams titleLp = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        titleView.setLayoutParams(titleLp);
        topBar.addView(titleView);

        TextView rotateBtn = new TextView(this);
        rotateBtn.setText("Rotate");
        rotateBtn.setTextColor(0xFF4ADE80);
        rotateBtn.setTextSize(15f);
        rotateBtn.setPadding(24, 14, 20, 14);
        rotateBtn.setOnClickListener(v -> {
            landscape = !landscape;
            setRequestedOrientation(landscape
                ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        });
        topBar.addView(rotateBtn);

        FrameLayout.LayoutParams barLp = new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.WRAP_CONTENT
        );
        barLp.gravity = Gravity.TOP;
        root.addView(topBar, barLp);

        setContentView(root);

        DefaultLoadControl loadControl = new DefaultLoadControl.Builder()
            .setBufferDurationsMs(15000, 60000, 2000, 4500)
            .build();
        DefaultTrackSelector trackSelector = new DefaultTrackSelector(this);
        player = new ExoPlayer.Builder(this)
            .setLoadControl(loadControl)
            .setTrackSelector(trackSelector)
            .build();
        playerView.setPlayer(player);
        player.addListener(new Player.Listener() {
            @Override
            public void onPlayerError(@NonNull PlaybackException error) {
                lastError = error.getErrorCodeName() + ": " + error.getMessage();
            }
        });

        if (url != null) {
            MediaItem item = MediaItem.fromUri(url);
            player.setMediaItem(item);
            if (startMs > 0) {
                player.seekTo(startMs);
            }
            player.prepare();
            player.play();
        }
    }

    private void finishWithResult() {
        Intent out = new Intent();
        if (player != null) {
            out.putExtra(EXTRA_POSITION_MS, Math.max(0L, player.getCurrentPosition()));
            out.putExtra(EXTRA_DURATION_MS, Math.max(0L, player.getDuration()));
        }
        if (lastError != null) {
            out.putExtra(EXTRA_ERROR, lastError);
        }
        setResult(Activity.RESULT_OK, out);
        finish();
    }

    @Override
    public void onBackPressed() {
        finishWithResult();
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (player != null) {
            player.pause();
        }
    }

    @Override
    protected void onDestroy() {
        if (player != null) {
            player.release();
            player = null;
        }
        super.onDestroy();
    }
}
