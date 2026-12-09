import 'package:flutter/material.dart';
import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/brand_logo.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../l10n/l10n.dart';

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final _controller = PageController();
  int _page = 0;

  void _next() {
    if (_page < 2) {
      _controller.nextPage(
          duration: const Duration(milliseconds: 280), curve: Curves.easeOut);
    } else {
      Navigator.pushReplacementNamed(context, '/login');
    }
  }

  void _goLogin() => Navigator.pushReplacementNamed(context, '/login');

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        children: [
          Expanded(
            child: PageView(
              controller: _controller,
              onPageChanged: (i) => setState(() => _page = i),
              children: [
                _slide1(),
                _slide2(),
                _slide3(onStart: _goLogin),
              ],
            ),
          ),
          Container(
            color: AppColors.surface,
            padding: EdgeInsets.fromLTRB(
                20, 10, 20, 16 + MediaQuery.of(context).padding.bottom),
            child: _page < 2
                ? Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      TextButton(
                        onPressed: _goLogin,
                        child: Text(context.l10n.skip,
                            style: TextStyle(
                                color: AppColors.textGrey,
                                fontWeight: FontWeight.w600)),
                      ),
                      Row(
                        children: List.generate(3, _dot),
                      ),
                      InkWell(
                        onTap: _next,
                        borderRadius: BorderRadius.circular(24),
                        child: Container(
                          width: 46,
                          height: 46,
                          decoration: BoxDecoration(
                            color: AppColors.surface,
                            shape: BoxShape.circle,
                            border: Border.all(color: AppColors.border),
                            boxShadow: [
                              BoxShadow(
                                color: AppColors.primary.withValues(alpha: 0.15),
                                blurRadius: 10,
                                offset: const Offset(0, 4),
                              ),
                            ],
                          ),
                          child: Icon(Icons.arrow_forward,
                              color: AppColors.primaryDark),
                        ),
                      ),
                    ],
                  )
                : const SizedBox.shrink(),
          ),
        ],
      ),
    );
  }

  Widget _dot(int i) {
    final active = i == _page;
    return AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      margin: const EdgeInsets.symmetric(horizontal: 4),
      width: active ? 18 : 8,
      height: 8,
      decoration: BoxDecoration(
        color: active ? AppColors.orange : AppColors.border,
        borderRadius: BorderRadius.circular(6),
      ),
    );
  }

  Widget _slide1() {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF1A4FD8), Color(0xFF83B9FB), Color(0xFFF3F6FD)],
          stops: [0, 0.35, 0.8],
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
        ),
      ),
      child: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              const SizedBox(height: 16),
              Icon(Icons.directions_bus_filled_rounded,
                  size: 64, color: AppColors.primaryDark),
              const SizedBox(height: 8),
              const BrandLogo(size: 36, onDark: false, showTagline: true),
              const SizedBox(height: 36),
              Text(
                context.l10n.onbTravelSmart,
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 32,
                  fontWeight: FontWeight.w900,
                  height: 1.15,
                  color: AppColors.primaryDark,
                ),
              ),
              const SizedBox(height: 14),
              Text(
                context.l10n.onbBookAnytime,
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 16, color: AppColors.textDark),
              ),
              const Spacer(),
              Container(
                padding: const EdgeInsets.all(22),
                decoration: BoxDecoration(
                  gradient: AppColors.headerGradient,
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.primary.withValues(alpha: 0.25),
                      blurRadius: 18,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.directions_bus_rounded,
                        size: 72, color: Colors.white),
                    SizedBox(width: 14),
                    Expanded(
                      child: Text(
                        context.l10n.onbSafeJourneys,
                        style: TextStyle(
                            color: Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.w700),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
            ],
          ),
        ),
      ),
    );
  }

  Widget _slide2() {
    final features = [
      (Icons.bolt_rounded, context.l10n.onbFastBooking, AppColors.primary),
      (Icons.verified_user_rounded, context.l10n.onbSecureTransactions, AppColors.primaryDark),
      (Icons.percent_rounded, context.l10n.onbOffers, AppColors.orange),
      (Icons.headset_mic_rounded, context.l10n.onbSupport, AppColors.primary),
    ];
    return Column(
      children: [
        Container(
          width: double.infinity,
          padding: EdgeInsets.fromLTRB(
              24, MediaQuery.of(context).padding.top + 24, 24, 28),
          decoration: const BoxDecoration(
            gradient: AppColors.headerGradient,
            borderRadius: BorderRadius.vertical(bottom: Radius.circular(32)),
          ),
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              children: [
                const Icon(Icons.directions_bus_rounded,
                    color: AppColors.primary, size: 32),
                Text(context.l10n.onbBusTicket,
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                const SizedBox(height: 6),
                const Text('Delhi  →  Jaipur',
                    style: TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
                Text('Sat, 06 Dec 2025',
                    style: TextStyle(fontSize: 12, color: AppColors.textGrey)),
                const SizedBox(height: 10),
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: AppColors.greenLight,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.check_circle, color: AppColors.green, size: 16),
                      SizedBox(width: 6),
                      Text(context.l10n.bookingConfirmed,
                          style: TextStyle(
                              color: AppColors.green,
                              fontWeight: FontWeight.w700,
                              fontSize: 12.5)),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        Expanded(
          child: Container(
            color: AppColors.surface,
            padding: const EdgeInsets.fromLTRB(22, 22, 22, 8),
            child: Column(
              children: [
                Text(context.l10n.onbEasyConvenient,
                    style:
                        TextStyle(fontSize: 24, fontWeight: FontWeight.w900)),
                Text(context.l10n.onbBooking,
                    style: TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.w900,
                        color: AppColors.orange)),
                const SizedBox(height: 18),
                ...features.map((f) => Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.symmetric(
                          horizontal: 14, vertical: 12),
                      decoration: BoxDecoration(
                        color: AppColors.background,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: AppColors.border),
                      ),
                      child: Row(
                        children: [
                          Icon(f.$1, color: f.$3, size: 24),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Text(f.$2,
                                style: const TextStyle(
                                    fontSize: 15, fontWeight: FontWeight.w700)),
                          ),
                        ],
                      ),
                    )),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _slide3({required VoidCallback onStart}) {
    return Column(
      children: [
        Container(
          width: double.infinity,
          padding: EdgeInsets.fromLTRB(
              24, MediaQuery.of(context).padding.top + 28, 24, 34),
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF1A4FD8), Color(0xFF83B9FB)],
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
            ),
          ),
          child: Column(
            children: [
              Text(context.l10n.onbYourJourney,
                  style: TextStyle(
                      color: AppColors.primaryDark,
                      fontSize: 30,
                      fontWeight: FontWeight.w900)),
              Text(context.l10n.onbOurPriority,
                  style: TextStyle(
                      color: AppColors.orange,
                      fontSize: 30,
                      fontWeight: FontWeight.w900)),
              const SizedBox(height: 10),
              Text(context.l10n.onbExploreIndia(AppConstants.appName),
                  style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textDark)),
              const SizedBox(height: 22),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: const [
                  Icon(Icons.account_balance, color: Colors.white, size: 42),
                  Icon(Icons.location_on, color: AppColors.orange, size: 44),
                  Icon(Icons.temple_hindu, color: Colors.white, size: 42),
                  Icon(Icons.mosque, color: Colors.white, size: 42),
                ],
              ),
            ],
          ),
        ),
        Expanded(
          child: Container(
            width: double.infinity,
            color: AppColors.surface,
            padding: const EdgeInsets.fromLTRB(24, 24, 24, 16),
            child: Column(
              children: [
                Container(
                  width: 64,
                  height: 64,
                  decoration: const BoxDecoration(
                    color: AppColors.primary,
                    shape: BoxShape.circle,
                  ),
                  child:
                      const Icon(Icons.check, color: Colors.white, size: 36),
                ),
                const SizedBox(height: 18),
                Text(context.l10n.onbLetsGetStarted,
                    style:
                        TextStyle(fontSize: 25, fontWeight: FontWeight.w900)),
                const SizedBox(height: 8),
                Text(
                  context.l10n.onbFirstTicket,
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 15, color: AppColors.textGrey),
                ),
                const Spacer(),
                GradientButton(
                  label: context.l10n.getStarted,
                  trailingIcon: Icons.arrow_forward,
                  onTap: onStart,
                ),
                const SizedBox(height: 12),
                TextButton(
                  onPressed: onStart,
                  child: Text(
                    context.l10n.skipForNow,
                    style: TextStyle(
                      color: AppColors.primary,
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      decoration: TextDecoration.underline,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
