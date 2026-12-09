import 'package:flutter/material.dart';
import '../../core/constants/app_constants.dart';
import '../../core/theme/app_colors.dart';
import '../../l10n/l10n.dart';

/// Mockup jaisa logo: orange-blue swoosh + 2 color brand text.
class BrandLogo extends StatelessWidget {
  final double size;
  final bool onDark;
  final bool showTagline;
  const BrandLogo({
    super.key,
    this.size = 26,
    this.onDark = true,
    this.showTagline = false,
  });

  @override
  Widget build(BuildContext context) {
    final first = onDark ? Colors.white : AppColors.primaryDark;
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Stack(
          clipBehavior: Clip.none,
          children: [
            CustomPaint(
              painter: _SwooshPainter(),
              child: Padding(
                padding: EdgeInsets.only(left: size * 0.3, top: size * 0.15),
                child: RichText(
                  text: TextSpan(
                    style: TextStyle(
                      fontSize: size,
                      fontWeight: FontWeight.w900,
                      fontStyle: FontStyle.italic,
                      letterSpacing: -0.5,
                      height: 1.1,
                    ),
                    children: [
                      TextSpan(
                          text: AppConstants.brandFirst,
                          style: TextStyle(color: first)),
                      const TextSpan(
                          text: AppConstants.brandSecond,
                          style: TextStyle(color: AppColors.orange)),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
        if (showTagline) ...[
          const SizedBox(height: 4),
          FittedBox(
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
        ],
      ],
    );
  }
}

class _SwooshPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final rect = Rect.fromLTWH(-size.height * 0.1, -size.height * 0.15,
        size.height * 1.6, size.height * 1.4);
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
    canvas.drawArc(rect, 3.4, 2.2, false, orange);
    canvas.drawArc(rect.deflate(size.height * 0.1), 3.5, 1.9, false, blue);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
