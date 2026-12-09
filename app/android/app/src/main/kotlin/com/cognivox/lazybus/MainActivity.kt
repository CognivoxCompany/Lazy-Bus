package com.cognivox.lazybus

import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build
import android.os.Bundle
import io.flutter.embedding.android.FlutterActivity

class MainActivity : FlutterActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Channel for push notifications; the manifest names it as FCM's default channel.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                "lazybus_updates",
                "Trip & booking updates",
                NotificationManager.IMPORTANCE_HIGH,
            ).apply { description = "Booking confirmations, trip alerts, offers and support replies" }
            getSystemService(NotificationManager::class.java)?.createNotificationChannel(channel)
        }
    }
}
