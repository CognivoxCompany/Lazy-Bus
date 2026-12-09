import 'package:flutter/widgets.dart';

import '../core/settings/app_prefs.dart';
import 'app_localizations.dart';

export 'app_localizations.dart';

extension L10nContext on BuildContext {
  /// App texts in the language picked in Settings → Language.
  AppLocalizations get l10n => AppLocalizations.of(this);
}

/// Texts for code that has no BuildContext (models, API errors, push). Uses the
/// language picked in Settings → Language at the time it is called.
AppLocalizations get l10nNow =>
    lookupAppLocalizations(Locale(AppPrefs.instance.language.value));

AppLocalizations _names(bool english) =>
    english ? lookupAppLocalizations(const Locale('en')) : l10nNow;

/// Short month name, 1 = Jan. [english] for the PDF ticket and shared text.
String monthShort(int month, {bool english = false}) =>
    _names(english).monthsShort.split(',')[month - 1];

/// Short weekday name, 1 = Mon (DateTime.weekday).
String weekdayShort(int weekday, {bool english = false}) =>
    _names(english).weekdaysShort.split(',')[weekday - 1];

/// "Male" / "female" / "Other" (as stored) -> name in the app's language.
String genderName(String gender) => switch (gender.toLowerCase()) {
  'male' => l10nNow.genderMale,
  'female' => l10nNow.genderFemale,
  'other' => l10nNow.genderOther,
  _ => gender,
};

/// A Refer & Earn reward ({type, value, maxAmount}) as text: "₹20" or "10% of the first trip (up to ₹50)".
String referralRewardText(BuildContext context, Map? rule) {
  final t = context.l10n;
  final value = (rule?['value'] as num?)?.round() ?? 0;
  if (value <= 0) return '₹0';
  if (rule?['type'] == 'percent') {
    final max = (rule?['maxAmount'] as num?)?.round() ?? 0;
    return t.rewardPercentOf('$value') + (max > 0 ? t.rewardUpTo('$max') : '');
  }
  return '₹$value';
}

/// Theme choice ("light" / "dark" / "system") in the app's language.
String themeName(BuildContext context, String theme) => switch (theme) {
  'dark' => context.l10n.themeDark,
  'system' => context.l10n.themeSystem,
  _ => context.l10n.themeLightName,
};
