import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';

import '../network/account_api.dart';
import '../network/api_client.dart';
import '../network/booking_api.dart';
import '../../l10n/l10n.dart';

/// Push notifications (Firebase Cloud Messaging).
///
/// The phone's token is sent to `/customer/push-token` after login; the backend
/// forgets it on logout. When the app is closed or in the background Android shows
/// the notification itself; tapping it opens the ticket or the Notifications screen.
class PushService {
  PushService._();
  static final PushService instance = PushService._();

  /// Set on MaterialApp so pushes can open screens and show banners from anywhere.
  static final navigatorKey = GlobalKey<NavigatorState>();
  static final messengerKey = GlobalKey<ScaffoldMessengerState>();

  bool _ready = false;
  RemoteMessage? _pending; // tapped before the home screen was up
  StreamSubscription<String>? _refreshSub;

  /// Called once in main(). A Firebase problem never stops the app from starting.
  Future<void> init() async {
    try {
      await Firebase.initializeApp();
      _ready = true;
    } catch (e) {
      debugPrint('[push] Firebase unavailable: $e');
      return;
    }
    FirebaseMessaging.onMessage.listen(_onForeground);
    FirebaseMessaging.onMessageOpenedApp.listen(_open);
    try {
      _pending = await FirebaseMessaging.instance.getInitialMessage();
    } catch (_) {}
  }

  /// After login (or a restored login): ask permission once and send the token.
  Future<void> register() async {
    if (!_ready) return;
    try {
      final fm = FirebaseMessaging.instance;
      final perm = await fm.requestPermission();
      if (perm.authorizationStatus == AuthorizationStatus.denied) return;
      // FCM registration token, which firebase-admin on the backend sends to. The newer
      // register()/onRegistered API gives an installation ID instead; switch together
      // with the backend.
      // ignore: deprecated_member_use
      final token = await fm.getToken();
      if (token != null) await _send(token);
      // ignore: deprecated_member_use
      _refreshSub ??= fm.onTokenRefresh.listen(
        (t) => _send(t).catchError((_) {}),
      );
    } catch (e) {
      debugPrint('[push] register failed: $e');
    }
  }

  Future<void> _send(String token) async {
    if (ApiClient.instance.token == null) return;
    await ApiClient.instance.post('/customer/push-token', {
      'token': token,
      'platform': 'android',
    });
  }

  /// The home screen calls this once it is showing, so a tap that launched the app opens its screen.
  void openPending() {
    final m = _pending;
    _pending = null;
    if (m != null) _open(m);
  }

  void _onForeground(RemoteMessage m) {
    AccountApi.instance.refreshUnread();
    final n = m.notification;
    if (n == null) return;
    messengerKey.currentState?.showSnackBar(
      SnackBar(
        content: Text(
          [
            n.title,
            n.body,
          ].whereType<String>().where((s) => s.isNotEmpty).join('\n'),
          maxLines: 3,
          overflow: TextOverflow.ellipsis,
        ),
        duration: const Duration(seconds: 5),
        action: SnackBarAction(label: l10nNow.view, onPressed: () => _open(m)),
      ),
    );
  }

  Future<void> _open(RemoteMessage m) async {
    final nav = navigatorKey.currentState;
    if (nav == null || ApiClient.instance.token == null) {
      _pending = m; // not logged in yet: open after the home screen shows
      return;
    }
    AccountApi.instance.refreshUnread();
    final id = m.data['notificationId'] as String?;
    if (id != null && id.isNotEmpty) {
      AccountApi.instance.markRead(ids: [id]).catchError((_) {});
    }
    final bookingId = m.data['bookingId'] as String? ?? '';
    if (bookingId.isNotEmpty) {
      try {
        final b = await BookingApi.instance.booking(bookingId);
        nav.pushNamed('/ticket', arguments: b);
        return;
      } catch (_) {
        // Booking could not be loaded: show the list instead.
      }
    }
    nav.pushNamed('/notifications');
  }
}
