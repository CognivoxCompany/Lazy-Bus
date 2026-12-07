import 'package:flutter/material.dart';

class AppColors {
  AppColors._();

  static const Color primary = Color(0xFF1A4FD8);
  static const Color primaryDark = Color(0xFF0B2A6F);
  static const Color orange = Color(0xFFFF8A00);
  static const Color orangeLight = Color(0xFFFFF1DF);
  static const Color background = Color(0xFFF3F6FD);
  static const Color tint = Color(0xFFE8EEFC);
  static const Color border = Color(0xFFDCE3F2);
  static const Color textDark = Color(0xFF0E1E4A);
  static const Color textGrey = Color(0xFF5B6478);
  static const Color green = Color(0xFF1B9E3E);
  static const Color greenLight = Color(0xFFE5F6EA);
  static const Color red = Color(0xFFE53935);
  static const Color redLight = Color(0xFFFDE8E8);
  static const Color star = Color(0xFFFFA000);
  static const Color purple = Color(0xFF5B2EBF);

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
