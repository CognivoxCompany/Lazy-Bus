import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'session.dart';

/// Why the login screen was opened from inside the app (shown on it as a note).
class LoginPrompt {
  final String message;
  const LoginPrompt(this.message);
}

/// Guests can browse; this asks them to log in when a step needs an account
/// (booking seats, My Bookings, Profile, ...) and brings them back after login.
class LoginGate {
  LoginGate._();

  static const _skipKey = 'login_skipped';

  /// The login route opened by [ensure], to come back to after OTP / Google.
  static Route<dynamic>? route;

  /// True once the customer tapped Skip on the login screen (Splash then opens Home).
  static Future<bool> skipped() async =>
      (await SharedPreferences.getInstance()).getBool(_skipKey) ?? false;

  static Future<void> setSkipped(bool v) async =>
      (await SharedPreferences.getInstance()).setBool(_skipKey, v);

  /// Logged in already → true. Otherwise opens login with [message]; true if they logged in.
  static Future<bool> ensure(BuildContext context, String message) async {
    if (Session.instance.isLoggedIn) return true;
    final ok = await Navigator.of(context)
        .pushNamed('/login', arguments: LoginPrompt(message));
    return ok == true && Session.instance.isLoggedIn;
  }

  /// Called by the login / OTP screens after a successful login. A new account
  /// first fills in its name and mobile number ("Almost done" screen).
  static void done(BuildContext context) {
    if (Session.instance.needsProfile) {
      Navigator.of(context).pushNamed('/complete-profile');
      return;
    }
    finish(context);
  }

  /// Back to where login was asked for (or Home).
  static void finish(BuildContext context) {
    final r = route;
    route = null;
    final nav = Navigator.of(context);
    if (r != null && r.isActive) {
      nav.popUntil((x) => x == r);
      nav.pop(true);
    } else {
      nav.pushNamedAndRemoveUntil('/home', (_) => false);
    }
  }
}
