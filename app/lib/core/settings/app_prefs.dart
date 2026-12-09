import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../network/api_client.dart';

/// App look settings from Settings → App Preferences. Kept on the phone (so they
/// apply before login) and on the account (`/customer/preferences`).
class AppPrefs {
  AppPrefs._();
  static final AppPrefs instance = AppPrefs._();

  static const _fontKey = 'pref_font_size';
  static const _themeKey = 'pref_theme';
  static const _langKey = 'pref_language';
  static const fontSizes = ['small', 'medium', 'large'];
  static const themes = ['light', 'dark', 'system'];

  /// light | dark | system (follow the phone)
  final theme = ValueNotifier<String>('light');

  static const languages = ['en', 'hi'];

  /// en | hi — the app's language (Settings → Language).
  final language = ValueNotifier<String>('en');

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

  /// Each language's name in its own script, as shown in the picker.
  static String languageName(String code) => switch (code) {
        'hi' => 'हिन्दी',
        _ => 'English',
      };

  /// Called once in main() before the first frame.
  Future<void> load() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString(_fontKey);
    if (fontSizes.contains(saved)) fontSize.value = saved!;
    final lang = prefs.getString(_langKey);
    if (languages.contains(lang)) language.value = lang!;
    final t = prefs.getString(_themeKey);
    if (themes.contains(t)) theme.value = t!;
  }

  Future<void> _storeTheme(String t) async {
    theme.value = t;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_themeKey, t);
  }

  /// Changes the theme now and saves it to the account; throws if the account save fails.
  Future<void> setTheme(String t) async {
    if (!themes.contains(t)) return;
    await _storeTheme(t);
    await ApiClient.instance.patch('/customer/preferences', {'theme': t});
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

  Future<void> _storeLanguage(String code) async {
    language.value = code;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_langKey, code);
  }

  /// Changes the language now and saves it to the account. The phone keeps the
  /// new language even when the account save fails (e.g. offline); throws then.
  Future<void> setLanguage(String code) async {
    if (!languages.contains(code)) return;
    await _storeLanguage(code);
    await ApiClient.instance.patch('/customer/preferences', {'language': code});
  }

  /// After login: use the size and language saved on the account (e.g. set on
  /// another phone).
  Future<void> pullFromAccount() async {
    try {
      final data = await ApiClient.instance.get('/customer/preferences');
      final p = (data['preferences'] as Map?)?.cast<String, dynamic>() ?? {};
      final size = p['fontSize'];
      if (size is String &&
          fontSizes.contains(size) &&
          size != fontSize.value) {
        await _store(size);
      }
      final t = p['theme'];
      if (t is String && themes.contains(t) && t != theme.value) {
        await _storeTheme(t);
      }
      final lang = p['language'];
      if (lang is String && languages.contains(lang) && lang != language.value) {
        await _storeLanguage(lang);
      }
    } catch (_) {}
  }
}
