import 'package:flutter/material.dart';

import '../../core/constants/app_constants.dart';
import '../../core/theme/app_colors.dart';
import '../../l10n/l10n.dart';

/// Mockup jaisa logo: orange-blue swoosh + 2 color brand text.
///
/// Animated: the swoosh draws itself in, the letters rise in one by one,
/// then a light shine sweeps across the name every few seconds.
class BrandLogo extends StatefulWidget {
  final double size;
  final bool onDark;
  final bool showTagline;
  final bool animate;
  const BrandLogo({
    super.key,
    this.size = 26,
    this.onDark = true,
    this.showTagline = false,
    this.animate = true,
  });

  @override
  State<BrandLogo> createState() => _BrandLogoState();
}

class _BrandLogoState extends State<BrandLogo> with TickerProviderStateMixin {
  // Intro: swoosh + letters. Shine: a light sweep after it. Both loop.
  late final AnimationController _intro = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1100),
  );
  late final AnimationController _shine = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 3600),
  );

  @override
  void initState() {
    super.initState();
    if (widget.animate) {
      _loop();
    } else {
      _intro.value = 1;
    }
  }

  /// Plays the intro, the shine, then waits ~1.5 s and plays it all again.
  Future<void> _loop() async {
    try {
      while (mounted) {
        _shine.value = 0;
        await _intro.forward(from: 0).orCancel;
        await _shine.animateTo(0.36).orCancel;
        await Future<void>.delayed(const Duration(milliseconds: 1500));
      }
    } on TickerCanceled {
      // Logo left the screen.
    }
  }

  @override
  void dispose() {
    _intro.dispose();
    _shine.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final size = widget.size;
    final first = widget.onDark ? Colors.white : AppColors.primaryDark;
    const word = AppConstants.brandFirst + AppConstants.brandSecond;
    final style = TextStyle(
      fontSize: size,
      fontWeight: FontWeight.w900,
      fontStyle: FontStyle.italic,
      letterSpacing: -0.5,
      height: 1.1,
    );

    // Each letter fades and rises in, a little after the one before it.
    Widget letters() => AnimatedBuilder(
      animation: _intro,
      builder: (_, _) => Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 0; i < word.length; i++)
            Builder(
              builder: (_) {
                final start = 0.25 + i * 0.06;
                final t = Curves.easeOutBack.transform(
                  ((_intro.value - start) / 0.35).clamp(0.0, 1.0),
                );
                return Opacity(
                  opacity: t.clamp(0.0, 1.0),
                  child: Transform.translate(
                    offset: Offset(0, (1 - t) * size * 0.5),
                    child: Text(
                      word[i],
                      style: style.copyWith(
                        color: i < AppConstants.brandFirst.length
                            ? first
                            : AppColors.orange,
                      ),
                    ),
                  ),
                );
              },
            ),
        ],
      ),
    );

    // A soft white band slides across the letters (first 35% of each loop).
    Widget shine(Widget child) => AnimatedBuilder(
      animation: _shine,
      child: child,
      builder: (_, c) {
        final p = (_shine.value / 0.35).clamp(0.0, 1.0);
        if (p <= 0 || p >= 1) return c!;
        return ShaderMask(
          blendMode: BlendMode.srcATop,
          shaderCallback: (r) => LinearGradient(
            begin: Alignment.centerLeft,
            end: Alignment.centerRight,
            colors: [
              Colors.white.withValues(alpha: 0),
              Colors.white.withValues(alpha: 0.85),
              Colors.white.withValues(alpha: 0),
            ],
            stops: [
              (p * 1.6 - 0.5).clamp(0.0, 1.0),
              (p * 1.6 - 0.3).clamp(0.0, 1.0),
              (p * 1.6 - 0.1).clamp(0.0, 1.0),
            ],
          ).createShader(r),
          child: c,
        );
      },
    );

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        AnimatedBuilder(
          animation: _intro,
          builder: (_, child) => CustomPaint(
            painter: _SwooshPainter(
              Curves.easeOutCubic.transform(
                (_intro.value / 0.6).clamp(0.0, 1.0),
              ),
            ),
            child: child,
          ),
          child: Padding(
            padding: EdgeInsets.only(left: size * 0.3, top: size * 0.15),
            child: shine(letters()),
          ),
        ),
        if (widget.showTagline) ...[
          const SizedBox(height: 4),
          FadeTransition(
            opacity: CurvedAnimation(
              parent: _intro,
              curve: const Interval(0.7, 1),
            ),
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(width: 16, height: 1.2, color: first),
                  const SizedBox(width: 6),
                  Text(
                    context.l10n.appTagline,
                    style: TextStyle(
                      color: first,
                      fontSize: size * 0.42,
                      fontWeight: FontWeight.w700,
                      fontStyle: FontStyle.italic,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Container(width: 16, height: 1.2, color: first),
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }
}

class _SwooshPainter extends CustomPainter {
  /// 0 → nothing drawn, 1 → full arcs.
  final double progress;
  _SwooshPainter([this.progress = 1]);

  @override
  void paint(Canvas canvas, Size size) {
    if (progress <= 0) return;
    final rect = Rect.fromLTWH(
      -size.height * 0.1,
      -size.height * 0.15,
      size.height * 1.6,
      size.height * 1.4,
    );
    final orange = Paint()
      ..color = AppColors.orange
      ..style = PaintingStyle.stroke
      ..strokeWidth = size.height * 0.09
      ..strokeCap = StrokeCap.round;
    final blue = Paint()
      ..color = const Color(0xFF3B7BEA)
      ..style = PaintingStyle.stroke
      ..strokeWidth = size.height * 0.06
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(rect, 3.4, 2.2 * progress, false, orange);
    canvas.drawArc(
      rect.deflate(size.height * 0.1),
      3.5,
      1.9 * progress,
      false,
      blue,
    );
  }

  @override
  bool shouldRepaint(covariant _SwooshPainter old) => old.progress != progress;
}
