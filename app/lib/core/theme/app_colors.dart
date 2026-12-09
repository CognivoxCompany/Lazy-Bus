import 'package:flutter/material.dart';

/// App colours. Brand colours are fixed; the neutral ones (backgrounds, cards,
/// borders, text) follow Settings → Theme through [dark], which the app sets
/// before building (see AppPrefs). Widgets read them at build time, so the whole
/// app is rebuilt when the theme changes.
class AppColors {
  AppColors._();

  /// True while the dark theme is in use.
  static bool dark = false;
  static Color _pick(int light, int night) => Color(dark ? night : light);

  static const Color primary = Color(0xFF1A4FD8);
  static const Color orange = Color(0xFFFF8A00);
  static const Color green = Color(0xFF1B9E3E);
  static const Color red = Color(0xFFE53935);
  static const Color star = Color(0xFFFFA000);
  static const Color purple = Color(0xFF5B2EBF);

  /// Deep navy for headings and icons; a light blue on the dark theme so it stays readable.
  static Color get primaryDark => _pick(0xFF0B2A6F, 0xFF9DB8FF);

  /// Cards, sheets and inputs (white on the light theme).
  static Color get surface => _pick(0xFFFFFFFF, 0xFF182033);
  static Color get background => _pick(0xFFF3F6FD, 0xFF0D1321);
  static Color get tint => _pick(0xFFE8EEFC, 0xFF1F2C4D);
  static Color get border => _pick(0xFFDCE3F2, 0xFF2B3753);
  static Color get textDark => _pick(0xFF0E1E4A, 0xFFE8EDF8);
  static Color get textGrey => _pick(0xFF5B6478, 0xFFA3ADC2);
  static Color get orangeLight => _pick(0xFFFFF1DF, 0xFF3A2A14);
  static Color get greenLight => _pick(0xFFE5F6EA, 0xFF16321F);
  static Color get redLight => _pick(0xFFFDE8E8, 0xFF3A1C1E);

  // Soft tints used by a few cards and chips.
  static Color get pinkLight => _pick(0xFFFFF0F3, 0xFF3A1D29);
  static Color get pinkBorder => _pick(0xFFFAD2DC, 0xFF5A2A3C);
  static Color get purpleLight => _pick(0xFFEBE7FC, 0xFF2A2347);
  static Color get blueLight => _pick(0xFFEDF2FD, 0xFF1C2740);
  static Color get greyLight => _pick(0xFFEDEFF3, 0xFF242C3D);
  static Color get greenBorder => _pick(0xFFBBE7C6, 0xFF24553A);
  static Color get redBorder => _pick(0xFFF5C2C0, 0xFF5C2A2A);

  /// Seat map: booked seats and their outline; ladies seats.
  static Color get seatBooked => _pick(0xFFE0E5F0, 0xFF2A3245);
  static Color get seatBookedBorder => _pick(0xFFC5CDDF, 0xFF3A4560);
  static Color get seatLegendBooked => _pick(0xFFD5DAE5, 0xFF2A3245);
  static Color get seatLadies => _pick(0xFFFCE4EC, 0xFF3A1D29);
  static Color get seatLadiesBorder => _pick(0xFFF8BBD0, 0xFF6A2A45);
  static Color get seatLadiesText => _pick(0xFFC2185B, 0xFFFF8AB4);

  static const LinearGradient headerGradient = LinearGradient(
    colors: [Color(0xFF0B2A6F), Color(0xFF1A4FD8), Color(0xFF4A8BF0)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static const LinearGradient orangeGradient = LinearGradient(
    colors: [Color(0xFFFFA733), Color(0xFFFF7A00)],
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
  );

  static const LinearGradient blueGradient = LinearGradient(
    colors: [Color(0xFF2F6BF0), Color(0xFF1240C4)],
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
  );

  static const LinearGradient skyGradient = LinearGradient(
    colors: [Color(0xFF1A4FD8), Color(0xFF6FA8F5), Color(0xFFE8F1FF)],
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
  );
}
