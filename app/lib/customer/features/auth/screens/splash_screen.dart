import 'package:flutter/material.dart';

import '../../../../core/auth/session.dart';
import '../../../../core/auth/login_gate.dart';
import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/brand_logo.dart';
import '../../../../l10n/l10n.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    _start();
  }

  /// Shows the splash at least ~2s while a saved login is checked, then opens Home or Login.
  Future<void> _start() async {
    final results = await Future.wait([
      Session.instance.restore().catchError((_) => false),
      Future.delayed(const Duration(milliseconds: 2200), () => true),
    ]);
    if (!mounted || _left) return;
    // Logged in, or skipped login before → Home; otherwise → Login.
    final guest = !results[0] && await LoginGate.skipped();
    if (!mounted || _left) return;
    // A login without name / mobile fills them in first.
    if (results[0] && Session.instance.needsProfile) {
      _go('/complete-profile');
      return;
    }
    _go(results[0] || guest ? '/home' : '/login');
  }

  bool _left = false;
  void _go(String route) {
    if (_left) return;
    _left = true;
    Navigator.pushReplacementNamed(context, route);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: GestureDetector(
        onTap: () {
          if (Session.instance.isLoggedIn) _go('/home');
        },
        child: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [
                Color(0xFF1B5CD9),
                Color(0xFF7CB4F8),
                Color(0xFFEAF3FF),
                Color(0xFF4778B8),
              ],
              stops: [0.0, 0.28, 0.55, 1.0],
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
            ),
          ),
          child: SafeArea(
            bottom: false,
            child: Column(
              children: [
                const SizedBox(height: 12),
                Align(
                  alignment: Alignment.topRight,
                  child: Padding(
                    padding: const EdgeInsets.only(right: 26),
                    child: Icon(
                      Icons.location_on,
                      color: Colors.white.withValues(alpha: 0.9),
                      size: 30,
                    ),
                  ),
                ),
                const SizedBox(height: 4),
                Container(
                  width: 96,
                  height: 70,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.92),
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: AppColors.orange, width: 2.5),
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.primaryDark.withValues(alpha: 0.15),
                        blurRadius: 16,
                        offset: const Offset(0, 6),
                      ),
                    ],
                  ),
                  child: Icon(
                    Icons.directions_bus_filled_rounded,
                    size: 46,
                    color: AppColors.primaryDark,
                  ),
                ),
                const SizedBox(height: 10),
                const BrandLogo(size: 40, onDark: false, showTagline: true),
                const SizedBox(height: 18),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  child: IntrinsicHeight(
                    child: Row(
                      children: [
                        _highlight(
                          Icons.bolt_rounded,
                          context.l10n.splashFastBooking,
                        ),
                        _vLine(),
                        _highlight(
                          Icons.verified_user_rounded,
                          context.l10n.splashSecurePayments,
                        ),
                        _vLine(),
                        _highlight(
                          Icons.discount_rounded,
                          context.l10n.splashExcitingOffers,
                        ),
                        _vLine(),
                        _highlight(
                          Icons.headset_mic_rounded,
                          context.l10n.splashSupport,
                        ),
                      ],
                    ),
                  ),
                ),
                const Spacer(),
                // Highway & bus card visual
                Container(
                  margin: const EdgeInsets.symmetric(horizontal: 28),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 20,
                    vertical: 18,
                  ),
                  decoration: BoxDecoration(
                    gradient: AppColors.headerGradient,
                    borderRadius: BorderRadius.circular(24),
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.primaryDark.withValues(alpha: 0.3),
                        blurRadius: 20,
                        offset: const Offset(0, 10),
                      ),
                    ],
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(
                        Icons.directions_bus_rounded,
                        color: Colors.white,
                        size: 64,
                      ),
                      const SizedBox(width: 12),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            AppConstants.appName,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 22,
                              fontWeight: FontWeight.w900,
                              fontStyle: FontStyle.italic,
                            ),
                          ),
                          Text(
                            context.l10n.splashCoaches,
                            style: TextStyle(
                              color: Colors.white70,
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 26),
                const SizedBox(
                  width: 34,
                  height: 34,
                  child: CircularProgressIndicator(
                    strokeWidth: 4,
                    valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  context.l10n.loading,
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const Spacer(),
                // Bottom skyline wave
                Container(
                  width: double.infinity,
                  padding: EdgeInsets.fromLTRB(
                    20,
                    18,
                    20,
                    16 + MediaQuery.of(context).padding.bottom,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.primaryDark,
                    border: Border(
                      top: BorderSide(color: AppColors.orange, width: 3),
                    ),
                    borderRadius: BorderRadius.vertical(
                      top: Radius.circular(28),
                    ),
                  ),
                  child: const Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Expanded(child: Divider(color: Colors.white38)),
                      Padding(
                        padding: EdgeInsets.symmetric(horizontal: 12),
                        child: Text(
                          AppConstants.company,
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 12.5,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                      Expanded(child: Divider(color: Colors.white38)),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _highlight(IconData icon, String label) {
    return Expanded(
      child: Column(
        children: [
          Icon(icon, color: AppColors.primaryDark, size: 24),
          const SizedBox(height: 4),
          Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              color: AppColors.textDark,
              fontSize: 12,
              fontWeight: FontWeight.w700,
              height: 1.2,
            ),
          ),
        ],
      ),
    );
  }

  Widget _vLine() => Container(
    width: 1,
    margin: const EdgeInsets.symmetric(vertical: 6),
    color: AppColors.primaryDark.withValues(alpha: 0.2),
  );
}
