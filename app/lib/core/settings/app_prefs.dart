import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../network/api_client.dart';

/// App look settings from Settings → App Preferences. Kept on the phone (so they
/// apply before login) and on the account (`/customer/preferences`).
class AppPrefs {
  AppPrefs._();
  static final AppPrefs instance = AppPrefs._();

  static const _fontKey = 'pref_font_size';
  static const fontSizes = ['small', 'medium', 'large'];

  /// small | medium | large
  final fontSize = ValueNotifier<String>('medium');

  /// Multiplier on top of the phone's own text size.
  static double scaleFor(String size) => switch (size) {
        'small' => 0.9,
        'large' => 1.15,
        _ => 1.0,
      };

  static String labelFor(String size) => switch (size) {
        'small' => 'Small',
        'large' => 'Large',
        _ => 'Medium',
      };

  /// Called once in main() before the first frame.
  Future<void> load() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString(_fontKey);
    if (fontSizes.contains(saved)) fontSize.value = saved!;
  }

  Future<void> _store(String size) async {
    fontSize.value = size;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_fontKey, size);
  }

  /// Changes the size now and saves it to the account. The phone keeps the new
  /// size even when the account save fails (e.g. offline); throws in that case.
  Future<void> setFontSize(String size) async {
    if (!fontSizes.contains(size)) return;
    await _store(size);
    await ApiClient.instance.patch('/customer/preferences', {'fontSize': size});
  }

  /// After login: use the size saved on the account (e.g. set on another phone).
  Future<void> pullFromAccount() async {
    try {
      final data = await ApiClient.instance.get('/customer/preferences');
      final p = (data['preferences'] as Map?)?.cast<String, dynamic>() ?? {};
      final size = p['fontSize'];
      if (size is String && fontSizes.contains(size) && size != fontSize.value) {
        await _store(size);
      }
    } catch (_) {}
  }
}
