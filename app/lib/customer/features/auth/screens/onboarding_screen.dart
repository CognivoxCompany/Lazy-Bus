import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../../core/auth/login_gate.dart';
import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/brand_logo.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../l10n/l10n.dart';

/// Three intro slides. Each one plays a short "story" when it comes on screen
/// (things arrive one after another, so people wait to see what happens next),
/// then keeps a gentle idle motion going.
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
        duration: const Duration(milliseconds: 380),
        curve: Curves.easeOutCubic,
      );
    } else {
      _goLogin();
    }
  }

  void _goLogin() => Navigator.pushReplacementNamed(context, '/login');

  /// "Skip for Now" on the last slide: browse as a guest.
  Future<void> _browse() async {
    await LoginGate.setSkipped(true);
    if (!mounted) return;
    Navigator.pushNamedAndRemoveUntil(context, '/home', (_) => false);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surface,
      body: Column(
        children: [
          Expanded(
            child: PageView(
              controller: _controller,
              onPageChanged: (i) => setState(() => _page = i),
              children: [
                _Slide1(active: _page == 0),
                _Slide2(active: _page == 1),
                _Slide3(active: _page == 2, onStart: _goLogin, onSkip: _browse),
              ],
            ),
          ),
          if (_page < 2)
            Container(
              color: AppColors.surface,
              padding: EdgeInsets.fromLTRB(
                20,
                10,
                20,
                16 + MediaQuery.of(context).padding.bottom,
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  TextButton(
                    onPressed: _goLogin,
                    child: Text(
                      context.l10n.skip,
                      style: TextStyle(
                        color: AppColors.textGrey,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  Row(children: List.generate(3, _dot)),
                  _NextButton(onTap: _next),
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _dot(int i) {
    final active = i == _page;
    return AnimatedContainer(
      duration: const Duration(milliseconds: 300),
      curve: Curves.easeOutBack,
      margin: const EdgeInsets.symmetric(horizontal: 4),
      width: active ? 22 : 8,
      height: 8,
      decoration: BoxDecoration(
        color: active ? AppColors.orange : AppColors.border,
        borderRadius: BorderRadius.circular(6),
      ),
    );
  }
}

/// Round "next" button with a soft pulse ring, inviting the tap.
class _NextButton extends StatefulWidget {
  const _NextButton({required this.onTap});
  final VoidCallback onTap;

  @override
  State<_NextButton> createState() => _NextButtonState();
}

class _NextButtonState extends State<_NextButton>
    with SingleTickerProviderStateMixin {
  late final _c = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1600),
  )..repeat();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 64,
      height: 64,
      child: Stack(
        alignment: Alignment.center,
        children: [
          AnimatedBuilder(
            animation: _c,
            builder: (_, _) => Container(
              width: 46 + 18 * _c.value,
              height: 46 + 18 * _c.value,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.primary.withValues(
                  alpha: 0.18 * (1 - _c.value),
                ),
              ),
            ),
          ),
          InkWell(
            onTap: widget.onTap,
            customBorder: const CircleBorder(),
            child: Container(
              width: 46,
              height: 46,
              decoration: BoxDecoration(
                gradient: AppColors.headerGradient,
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: AppColors.primary.withValues(alpha: 0.3),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: const Icon(Icons.arrow_forward, color: Colors.white),
            ),
          ),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// Shared animation plumbing
// ---------------------------------------------------------------------------

/// A slide with an intro timeline (plays each time the slide becomes active)
/// and an idle loop for gentle motion afterwards.
abstract class _AnimatedSlide extends StatefulWidget {
  const _AnimatedSlide({required this.active});
  final bool active;
}

abstract class _AnimatedSlideState<T extends _AnimatedSlide> extends State<T>
    with TickerProviderStateMixin {
  Duration get introLength;
  late final AnimationController intro = AnimationController(
    vsync: this,
    duration: introLength,
  );
  late final AnimationController loop = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 2400),
  );

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && widget.active) _play();
    });
  }

  @override
  void didUpdateWidget(covariant T old) {
    super.didUpdateWidget(old);
    if (widget.active && !old.active) _play();
  }

  void _play() {
    if (MediaQuery.of(context).disableAnimations) {
      intro.value = 1;
      return;
    }
    intro.forward(from: 0);
    if (!loop.isAnimating) loop.repeat();
  }

  @override
  void dispose() {
    intro.dispose();
    loop.dispose();
    super.dispose();
  }

  /// 0→1 between [a] and [b] (fractions of the intro).
  Animation<double> at(
    double a,
    double b, [
    Curve curve = Curves.easeOutCubic,
  ]) => CurvedAnimation(
    parent: intro,
    curve: Interval(a, b, curve: curve),
  );

  /// Fades in while sliding from [from] and scaling from [scale].
  Widget reveal(
    Animation<double> a,
    Widget child, {
    Offset from = const Offset(0, 28),
    double scale = 1,
  }) {
    return AnimatedBuilder(
      animation: a,
      child: child,
      builder: (_, c) {
        final v = a.value;
        return Opacity(
          opacity: v.clamp(0.0, 1.0),
          child: Transform.translate(
            offset: from * (1 - v),
            child: Transform.scale(scale: scale + (1 - scale) * v, child: c),
          ),
        );
      },
    );
  }
}

// ---------------------------------------------------------------------------
// Slide 1: the bus races in, brakes in the middle, the brand appears.
// ---------------------------------------------------------------------------

class _Slide1 extends _AnimatedSlide {
  const _Slide1({required super.active});

  @override
  State<_Slide1> createState() => _Slide1State();
}

class _Slide1State extends _AnimatedSlideState<_Slide1> {
  @override
  Duration get introLength => const Duration(milliseconds: 3600);

  @override
  Widget build(BuildContext context) {
    final drive = at(0.0, 0.30, Curves.easeOutQuart);
    final brake = at(0.26, 0.38, Curves.easeOut);
    final lines = [
      context.l10n.onbTravelSmart.split('\n').first,
      if (context.l10n.onbTravelSmart.contains('\n'))
        context.l10n.onbTravelSmart.split('\n').last,
    ];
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
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 16, 24, 20),
          child: Column(
            children: [
              // The bus: rushes in from the left with speed lines, then brakes (tilts forward and settles).
              SizedBox(
                height: 84,
                child: LayoutBuilder(
                  builder: (context, box) {
                    return AnimatedBuilder(
                      animation: Listenable.merge([intro, loop]),
                      builder: (_, _) {
                        final w = box.maxWidth;
                        final x =
                            -w / 2 -
                            60 +
                            (w / 2 + 60) * drive.value; // centre offset
                        final tilt = math.sin(brake.value * math.pi) * 0.12;
                        final idle = intro.isCompleted
                            ? math.sin(loop.value * 2 * math.pi) * 2
                            : 0.0;
                        final speed = (1 - drive.value);
                        return Stack(
                          alignment: Alignment.center,
                          clipBehavior: Clip.none,
                          children: [
                            for (var i = 0; i < 3; i++)
                              Transform.translate(
                                offset: Offset(x - 58 - i * 8, -12.0 + i * 12),
                                child: Opacity(
                                  opacity: (speed * 1.4).clamp(0.0, 1.0),
                                  child: Container(
                                    width: 26 + 20 * speed,
                                    height: 3,
                                    decoration: BoxDecoration(
                                      color: Colors.white.withValues(
                                        alpha: 0.8,
                                      ),
                                      borderRadius: BorderRadius.circular(2),
                                    ),
                                  ),
                                ),
                              ),
                            Transform.translate(
                              offset: Offset(x, idle),
                              child: Transform.rotate(
                                angle: tilt,
                                alignment: Alignment.bottomCenter,
                                child: Icon(
                                  Icons.directions_bus_filled_rounded,
                                  size: 64,
                                  color: AppColors.primaryDark,
                                ),
                              ),
                            ),
                          ],
                        );
                      },
                    );
                  },
                ),
              ),
              const SizedBox(height: 4),
              reveal(
                at(0.34, 0.55, Curves.elasticOut),
                const BrandLogo(size: 36, onDark: false, showTagline: true),
                from: Offset.zero,
                scale: 0.4,
              ),
              const SizedBox(height: 32),
              for (var i = 0; i < lines.length; i++)
                reveal(
                  at(0.50 + i * 0.08, 0.66 + i * 0.08, Curves.easeOutBack),
                  Text(
                    lines[i],
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 32,
                      fontWeight: FontWeight.w900,
                      height: 1.15,
                      color: AppColors.primaryDark,
                    ),
                  ),
                  from: const Offset(0, 34),
                ),
              const SizedBox(height: 14),
              reveal(
                at(0.66, 0.80),
                Text(
                  context.l10n.onbBookAnytime,
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 16, color: AppColors.textDark),
                ),
                from: const Offset(0, 12),
              ),
              const Spacer(),
              reveal(
                at(0.76, 0.92, Curves.easeOutBack),
                _card(),
                from: const Offset(0, 80),
              ),
            ],
          ),
        ),
      ),
    );
  }

  /// Blue card; its bus drives in after the card lands, and a light sweep passes over it.
  Widget _card() {
    final busIn = at(0.88, 1.0, Curves.easeOutBack);
    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: Container(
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
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            Row(
              children: [
                reveal(
                  busIn,
                  const Icon(
                    Icons.directions_bus_rounded,
                    size: 72,
                    color: Colors.white,
                  ),
                  from: const Offset(-90, 0),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Text(
                    context.l10n.onbSafeJourneys,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ),
            // Shine sweep (idle).
            Positioned.fill(
              child: IgnorePointer(
                child: AnimatedBuilder(
                  animation: loop,
                  builder: (_, _) => FractionalTranslation(
                    translation: Offset(-1.5 + 3 * loop.value, 0),
                    child: Transform.rotate(
                      angle: 0.3,
                      child: Container(
                        width: 40,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: [
                              Colors.white.withValues(alpha: 0),
                              Colors.white.withValues(
                                alpha: intro.isCompleted ? 0.22 : 0,
                              ),
                              Colors.white.withValues(alpha: 0),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// Slide 2: a ticket is printed, the bus travels the route, then — stamp! Confirmed.
// ---------------------------------------------------------------------------

class _Slide2 extends _AnimatedSlide {
  const _Slide2({required super.active});

  @override
  State<_Slide2> createState() => _Slide2State();
}

class _Slide2State extends _AnimatedSlideState<_Slide2> {
  @override
  Duration get introLength => const Duration(milliseconds: 4200);

  @override
  Widget build(BuildContext context) {
    final features = [
      (Icons.bolt_rounded, context.l10n.onbFastBooking, AppColors.primary),
      (
        Icons.verified_user_rounded,
        context.l10n.onbSecureTransactions,
        AppColors.primaryDark,
      ),
      (Icons.percent_rounded, context.l10n.onbOffers, AppColors.orange),
      (Icons.headset_mic_rounded, context.l10n.onbSupport, AppColors.primary),
    ];
    final print = at(0.0, 0.22, Curves.easeOutCubic);
    return Column(
      children: [
        Container(
          width: double.infinity,
          padding: EdgeInsets.fromLTRB(
            24,
            MediaQuery.of(context).padding.top + 24,
            24,
            28,
          ),
          decoration: const BoxDecoration(
            gradient: AppColors.headerGradient,
            borderRadius: BorderRadius.vertical(bottom: Radius.circular(32)),
          ),
          // The ticket comes down out of a "printer slot" at the top.
          child: AnimatedBuilder(
            animation: print,
            builder: (_, child) => ClipRect(
              child: Align(
                alignment: Alignment.bottomCenter,
                heightFactor: print.value.clamp(0.0, 1.0),
                child: child,
              ),
            ),
            child: _ticket(),
          ),
        ),
        Expanded(
          child: Container(
            color: AppColors.surface,
            padding: const EdgeInsets.fromLTRB(22, 22, 22, 8),
            child: Column(
              children: [
                reveal(
                  at(0.62, 0.74),
                  Text(
                    context.l10n.onbEasyConvenient,
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
                reveal(
                  at(0.68, 0.82, Curves.elasticOut),
                  Text(
                    context.l10n.onbBooking,
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w900,
                      color: AppColors.orange,
                    ),
                  ),
                  from: Offset.zero,
                  scale: 0.3,
                ),
                const SizedBox(height: 18),
                for (var i = 0; i < features.length; i++)
                  reveal(
                    at(0.72 + i * 0.06, 0.86 + i * 0.035, Curves.easeOutBack),
                    _feature(features[i], i),
                    from: const Offset(160, 0),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _feature((IconData, String, Color) f, int i) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: AppColors.background,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          // Icons take turns giving a little bounce while idle.
          AnimatedBuilder(
            animation: loop,
            builder: (_, child) {
              final p = ((loop.value * 4) - i).clamp(0.0, 1.0);
              final s = intro.isCompleted
                  ? 1 + 0.18 * math.sin(p * math.pi)
                  : 1.0;
              return Transform.scale(scale: s, child: child);
            },
            child: Icon(f.$1, color: f.$3, size: 24),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Text(
              f.$2,
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }

  Widget _ticket() {
    final from = at(0.20, 0.28);
    final travel = at(0.28, 0.46, Curves.easeInOutCubic);
    final to = at(0.44, 0.52, Curves.easeOutBack);
    final date = at(0.48, 0.56);
    final stamp = at(0.54, 0.64, Curves.easeOutBack);
    final burst = at(0.58, 0.78, Curves.easeOut);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Column(
        children: [
          const Icon(
            Icons.confirmation_number_rounded,
            color: AppColors.primary,
            size: 30,
          ),
          Text(
            context.l10n.onbBusTicket,
            style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
          ),
          const SizedBox(height: 10),
          // Delhi —(bus travels)→ Jaipur
          Row(
            children: [
              reveal(
                from,
                const Text(
                  'Delhi',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                ),
                from: const Offset(-20, 0),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: SizedBox(
                  height: 26,
                  child: LayoutBuilder(
                    builder: (_, box) {
                      return AnimatedBuilder(
                        animation: travel,
                        builder: (_, _) {
                          final w = box.maxWidth;
                          final t = travel.value;
                          return Stack(
                            alignment: Alignment.centerLeft,
                            children: [
                              CustomPaint(
                                size: Size(w, 26),
                                painter: _DashPainter(
                                  progress: t,
                                  color: AppColors.border,
                                ),
                              ),
                              Positioned(
                                left: (w - 22) * t,
                                child: Opacity(
                                  opacity: from.value.clamp(0.0, 1.0),
                                  child: const Icon(
                                    Icons.directions_bus_rounded,
                                    size: 22,
                                    color: AppColors.primary,
                                  ),
                                ),
                              ),
                            ],
                          );
                        },
                      );
                    },
                  ),
                ),
              ),
              const SizedBox(width: 8),
              reveal(
                to,
                const Text(
                  'Jaipur',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                ),
                from: Offset.zero,
                scale: 0.4,
              ),
            ],
          ),
          reveal(
            date,
            Text(
              'Sat, 06 Dec 2025',
              style: TextStyle(fontSize: 12, color: AppColors.textGrey),
            ),
            from: const Offset(0, 6),
          ),
          const SizedBox(height: 10),
          // The stamp lands from above, big and tilted, then settles; a little burst around it.
          SizedBox(
            height: 40,
            child: Stack(
              alignment: Alignment.center,
              clipBehavior: Clip.none,
              children: [
                AnimatedBuilder(
                  animation: burst,
                  builder: (_, _) => CustomPaint(
                    size: const Size(220, 40),
                    painter: _BurstPainter(burst.value),
                  ),
                ),
                AnimatedBuilder(
                  animation: stamp,
                  builder: (_, child) {
                    final v = stamp.value;
                    return Opacity(
                      opacity: v.clamp(0.0, 1.0),
                      child: Transform.rotate(
                        angle: -0.35 * (1 - v),
                        child: Transform.scale(
                          scale: 2.4 - 1.4 * v,
                          child: child,
                        ),
                      ),
                    );
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.greenLight,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                        color: AppColors.green.withValues(alpha: 0.4),
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.check_circle,
                          color: AppColors.green,
                          size: 16,
                        ),
                        const SizedBox(width: 6),
                        Text(
                          context.l10n.bookingConfirmed,
                          style: TextStyle(
                            color: AppColors.green,
                            fontWeight: FontWeight.w700,
                            fontSize: 12.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Dashed route line, drawn solid blue up to [progress].
class _DashPainter extends CustomPainter {
  _DashPainter({required this.progress, required this.color});
  final double progress;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final y = size.height / 2;
    final grey = Paint()
      ..color = color
      ..strokeWidth = 2
      ..strokeCap = StrokeCap.round;
    final blue = Paint()
      ..color = AppColors.primary
      ..strokeWidth = 2.4
      ..strokeCap = StrokeCap.round;
    for (double x = 0; x < size.width; x += 8) {
      canvas.drawLine(
        Offset(x, y),
        Offset(math.min(x + 4, size.width), y),
        x < size.width * progress ? blue : grey,
      );
    }
  }

  @override
  bool shouldRepaint(_DashPainter old) => old.progress != progress;
}

/// Small coloured dots flying out from the centre (0→1), fading as they go.
class _BurstPainter extends CustomPainter {
  _BurstPainter(this.t);
  final double t;
  static const _colors = [
    AppColors.orange,
    AppColors.primary,
    AppColors.green,
    Color(0xFFE91E63),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    if (t <= 0 || t >= 1) return;
    final c = size.center(Offset.zero);
    for (var i = 0; i < 16; i++) {
      final a = i * math.pi * 2 / 16 + 0.2;
      final r = 30 + 70 * t;
      final p = c + Offset(math.cos(a) * r * 1.4, math.sin(a) * r * 0.45);
      canvas.drawCircle(
        p,
        3.2 * (1 - t) + 0.8,
        Paint()..color = _colors[i % _colors.length].withValues(alpha: 1 - t),
      );
    }
  }

  @override
  bool shouldRepaint(_BurstPainter old) => old.t != t;
}

// ---------------------------------------------------------------------------
// Slide 3: India's landmarks rise, the pin drops, the bus reaches it, the tick draws itself.
// ---------------------------------------------------------------------------

class _Slide3 extends _AnimatedSlide {
  const _Slide3({
    required super.active,
    required this.onStart,
    required this.onSkip,
  });
  final VoidCallback onStart;
  final VoidCallback onSkip;

  @override
  State<_Slide3> createState() => _Slide3State();
}

class _Slide3State extends _AnimatedSlideState<_Slide3> {
  @override
  Duration get introLength => const Duration(milliseconds: 4000);

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          width: double.infinity,
          padding: EdgeInsets.fromLTRB(
            24,
            MediaQuery.of(context).padding.top + 28,
            24,
            22,
          ),
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF1A4FD8), Color(0xFF83B9FB)],
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
            ),
          ),
          child: Column(
            children: [
              reveal(
                at(0.0, 0.14),
                Text(
                  context.l10n.onbYourJourney,
                  style: TextStyle(
                    color: AppColors.primaryDark,
                    fontSize: 30,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                from: const Offset(0, -30),
              ),
              reveal(
                at(0.10, 0.28, Curves.elasticOut),
                Text(
                  context.l10n.onbOurPriority,
                  style: const TextStyle(
                    color: AppColors.orange,
                    fontSize: 30,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                from: Offset.zero,
                scale: 0.3,
              ),
              const SizedBox(height: 10),
              reveal(
                at(0.22, 0.32),
                Text(
                  context.l10n.onbExploreIndia(AppConstants.appName),
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textDark,
                  ),
                ),
                from: const Offset(0, 10),
              ),
              const SizedBox(height: 18),
              _landmarks(),
            ],
          ),
        ),
        Expanded(
          child: Container(
            width: double.infinity,
            color: AppColors.surface,
            padding: EdgeInsets.fromLTRB(
              24,
              24,
              24,
              16 + MediaQuery.of(context).padding.bottom,
            ),
            child: Column(
              children: [
                _tick(),
                const SizedBox(height: 18),
                reveal(
                  at(0.80, 0.90, Curves.easeOutBack),
                  Text(
                    context.l10n.onbLetsGetStarted,
                    style: const TextStyle(
                      fontSize: 25,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                reveal(
                  at(0.84, 0.94),
                  Text(
                    context.l10n.onbFirstTicket,
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 15, color: AppColors.textGrey),
                  ),
                  from: const Offset(0, 10),
                ),
                const Spacer(),
                reveal(
                  at(0.88, 1.0, Curves.easeOutBack),
                  // Soft breathing glow keeps the eye on the button.
                  AnimatedBuilder(
                    animation: loop,
                    builder: (_, child) {
                      final g = intro.isCompleted
                          ? (math.sin(loop.value * 2 * math.pi) + 1) / 2
                          : 0.0;
                      return DecoratedBox(
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(30),
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.orange.withValues(
                                alpha: 0.15 + 0.25 * g,
                              ),
                              blurRadius: 10 + 14 * g,
                              spreadRadius: 1 + 2 * g,
                            ),
                          ],
                        ),
                        child: child,
                      );
                    },
                    child: GradientButton(
                      label: context.l10n.getStarted,
                      trailingIcon: Icons.arrow_forward,
                      onTap: widget.onStart,
                    ),
                  ),
                  from: const Offset(0, 60),
                ),
                const SizedBox(height: 12),
                reveal(
                  at(0.92, 1.0),
                  TextButton(
                    onPressed: widget.onSkip,
                    child: Text(
                      context.l10n.skipForNow,
                      style: const TextStyle(
                        color: AppColors.primary,
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                        decoration: TextDecoration.underline,
                      ),
                    ),
                  ),
                  from: Offset.zero,
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  /// Landmarks pop up one by one; the pin drops in and keeps pulsing;
  /// a bus drives along the road below and stops under the pin.
  Widget _landmarks() {
    const icons = [
      Icons.account_balance,
      Icons.location_on,
      Icons.temple_hindu,
      Icons.mosque,
    ];
    return SizedBox(
      height: 84,
      child: LayoutBuilder(
        builder: (context, box) {
          final w = box.maxWidth;
          final slot = w / icons.length;
          final busGo = at(0.46, 0.66, Curves.easeInOutCubic);
          return AnimatedBuilder(
            animation: Listenable.merge([intro, loop]),
            builder: (_, _) {
              final pinX = slot * 1.5;
              return Stack(
                clipBehavior: Clip.none,
                children: [
                  // Road
                  Positioned(
                    left: 0,
                    right: 0,
                    bottom: 6,
                    child: Opacity(
                      opacity: at(0.30, 0.40).value,
                      child: CustomPaint(
                        size: Size(w, 4),
                        painter: _DashPainter(
                          progress: busGo.value * (pinX / w),
                          color: Colors.white54,
                        ),
                      ),
                    ),
                  ),
                  for (var i = 0; i < icons.length; i++)
                    Positioned(
                      left: slot * i + (slot - 44) / 2,
                      top: 0,
                      child: i == 1
                          ? _pin(i)
                          : reveal(
                              at(
                                0.26 + i * 0.05,
                                0.42 + i * 0.05,
                                Curves.elasticOut,
                              ),
                              Icon(icons[i], color: Colors.white, size: 42),
                              from: const Offset(0, 26),
                              scale: 0.2,
                            ),
                    ),
                  // Bus drives from the left edge to under the pin.
                  Positioned(
                    left: -30 + (pinX - 12 + 30) * busGo.value,
                    bottom: 8,
                    child: Opacity(
                      opacity: busGo.value > 0 ? 1 : 0,
                      child: const Icon(
                        Icons.directions_bus_filled_rounded,
                        size: 24,
                        color: Colors.white,
                      ),
                    ),
                  ),
                ],
              );
            },
          );
        },
      ),
    );
  }

  Widget _pin(int i) {
    final drop = at(0.40, 0.56, Curves.bounceOut);
    final v = drop.value;
    final pulse = intro.isCompleted ? loop.value : 0.0;
    return SizedBox(
      width: 44,
      height: 56,
      child: Stack(
        alignment: Alignment.topCenter,
        clipBehavior: Clip.none,
        children: [
          // Pulse ring where the pin lands.
          Positioned(
            top: 36,
            child: Opacity(
              opacity: intro.isCompleted ? (1 - pulse) * 0.8 : 0,
              child: Container(
                width: 12 + 30 * pulse,
                height: (12 + 30 * pulse) * 0.35,
                decoration: BoxDecoration(
                  borderRadius: const BorderRadius.all(
                    Radius.elliptical(40, 14),
                  ),
                  border: Border.all(color: AppColors.orange, width: 2),
                ),
              ),
            ),
          ),
          Transform.translate(
            offset: Offset(0, -80 * (1 - v)),
            child: Opacity(
              opacity: v.clamp(0.0, 1.0),
              child: const Icon(
                Icons.location_on,
                color: AppColors.orange,
                size: 44,
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// Circle grows in, then the tick draws itself; ripple rings follow.
  Widget _tick() {
    final circle = at(0.62, 0.74, Curves.easeOutBack);
    final draw = at(0.72, 0.84, Curves.easeOutCubic);
    return SizedBox(
      width: 96,
      height: 96,
      child: AnimatedBuilder(
        animation: Listenable.merge([intro, loop]),
        builder: (_, _) {
          final ring = intro.isCompleted ? loop.value : 0.0;
          return Stack(
            alignment: Alignment.center,
            children: [
              if (intro.isCompleted)
                Container(
                  width: 64 + 30 * ring,
                  height: 64 + 30 * ring,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: AppColors.primary.withValues(
                      alpha: 0.18 * (1 - ring),
                    ),
                  ),
                ),
              Transform.scale(
                scale: circle.value,
                child: Container(
                  width: 64,
                  height: 64,
                  decoration: const BoxDecoration(
                    color: AppColors.primary,
                    shape: BoxShape.circle,
                  ),
                  child: CustomPaint(painter: _TickPainter(draw.value)),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

/// A white tick drawn up to [t] (0→1).
class _TickPainter extends CustomPainter {
  _TickPainter(this.t);
  final double t;

  @override
  void paint(Canvas canvas, Size s) {
    if (t <= 0) return;
    final path = Path()
      ..moveTo(s.width * 0.28, s.height * 0.52)
      ..lineTo(s.width * 0.44, s.height * 0.67)
      ..lineTo(s.width * 0.73, s.height * 0.36);
    final metric = path.computeMetrics().first;
    canvas.drawPath(
      metric.extractPath(0, metric.length * t),
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 5
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );
  }

  @override
  bool shouldRepaint(_TickPainter old) => old.t != t;
}
