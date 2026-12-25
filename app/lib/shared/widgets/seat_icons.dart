import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

/// How a seat or berth looks on the seat map and in the "Know your seat types" table.
enum SeatLook { free, femaleOnly, sold, soldFemale, selected }

/// A seat (chair from above) or a sleeper berth (bed with its pillow bar), with a person inside.
/// Sold ones are faded and crossed out.
class SeatIcon extends StatelessWidget {
  const SeatIcon({
    super.key,
    required this.look,
    this.sleeper = false,
    this.width = 40,
    this.height,
  });

  final SeatLook look;
  final bool sleeper;
  final double width;

  /// Defaults to a square chair, or a berth a bit over twice as long as wide.
  final double? height;

  static const Color _pink = Color(0xFFE6259B);

  bool get _sold => look == SeatLook.sold || look == SeatLook.soldFemale;
  bool get _female =>
      look == SeatLook.femaleOnly || look == SeatLook.soldFemale;

  @override
  Widget build(BuildContext context) {
    final dark = AppColors.dark;
    final selected = look == SeatLook.selected;
    final base = _female
        ? (dark ? const Color(0xFFFF7CC4) : _pink)
        : (dark ? const Color(0xFF8FAEFF) : AppColors.primary);
    final line = selected
        ? const Color(0xFFE56F00)
        : _sold
        ? base.withValues(alpha: dark ? 0.35 : 0.22)
        : base;
    final fill = selected
        ? AppColors.orange
        : _sold
        ? base.withValues(alpha: 0.04)
        : AppColors.surface;
    final person = selected
        ? Colors.white
        : base.withValues(alpha: _sold ? 0.3 : 0.75);
    final h = height ?? (sleeper ? width * 2.2 : width);

    return SizedBox(
      width: width,
      height: h,
      child: CustomPaint(
        painter: sleeper
            ? _BerthPainter(
                line: line,
                fill: fill,
                pillow: selected
                    ? Colors.white.withValues(alpha: 0.55)
                    : base.withValues(alpha: _sold ? 0.12 : 0.2),
              )
            : _ChairPainter(line: line, fill: fill),
        foregroundPainter: _sold
            ? _CrossPainter(
                color: AppColors.textGrey.withValues(alpha: 0.4),
                centerY: sleeper ? 0.46 : 0.42,
                size: width * (sleeper ? 0.62 : 0.5),
              )
            : null,
        child: Align(
          alignment: Alignment(0, sleeper ? -0.1 : -0.22),
          child: Icon(
            _female ? Icons.woman_rounded : Icons.man_rounded,
            size: width * (sleeper ? 0.62 : 0.56),
            color: person,
          ),
        ),
      ),
    );
  }
}

class _ChairPainter extends CustomPainter {
  const _ChairPainter({required this.line, required this.fill});
  final Color line;
  final Color fill;

  @override
  void paint(Canvas canvas, Size s) {
    double x(double v) => v * s.width;
    double y(double v) => v * s.height;
    final f = Paint()..color = fill;
    final l = Paint()
      ..color = line
      ..style = PaintingStyle.stroke
      ..strokeJoin = StrokeJoin.round
      ..strokeWidth = s.width * 0.05;

    // Armrests and front edge: a U around the cushion.
    final arms = Path()
      ..moveTo(x(.03), y(.42))
      ..quadraticBezierTo(x(.03), y(.33), x(.115), y(.33))
      ..quadraticBezierTo(x(.2), y(.33), x(.2), y(.42))
      ..lineTo(x(.2), y(.68))
      ..quadraticBezierTo(x(.2), y(.79), x(.31), y(.79))
      ..lineTo(x(.69), y(.79))
      ..quadraticBezierTo(x(.8), y(.79), x(.8), y(.68))
      ..lineTo(x(.8), y(.42))
      ..quadraticBezierTo(x(.8), y(.33), x(.885), y(.33))
      ..quadraticBezierTo(x(.97), y(.33), x(.97), y(.42))
      ..lineTo(x(.97), y(.86))
      ..quadraticBezierTo(x(.97), y(.97), x(.86), y(.97))
      ..lineTo(x(.14), y(.97))
      ..quadraticBezierTo(x(.03), y(.97), x(.03), y(.86))
      ..close();
    // Backrest, open where the armrests start.
    final back = Path()
      ..moveTo(x(.115), y(.33))
      ..lineTo(x(.115), y(.15))
      ..quadraticBezierTo(x(.115), y(.03), x(.235), y(.03))
      ..lineTo(x(.765), y(.03))
      ..quadraticBezierTo(x(.885), y(.03), x(.885), y(.15))
      ..lineTo(x(.885), y(.33));

    canvas.drawPath(
      Path()..addRRect(
        RRect.fromLTRBR(
          x(.115),
          y(.03),
          x(.885),
          y(.9),
          Radius.circular(x(.12)),
        ),
      ),
      f,
    );
    canvas.drawPath(back, l);
    canvas.drawPath(arms, f);
    canvas.drawPath(arms, l);
  }

  @override
  bool shouldRepaint(_ChairPainter o) => o.line != line || o.fill != fill;
}

class _BerthPainter extends CustomPainter {
  const _BerthPainter({
    required this.line,
    required this.fill,
    required this.pillow,
  });
  final Color line;
  final Color fill;
  final Color pillow;

  @override
  void paint(Canvas canvas, Size s) {
    final box = RRect.fromRectAndRadius(
      (Offset.zero & s).deflate(1),
      Radius.circular(s.width * 0.15),
    );
    canvas.drawRRect(box, Paint()..color = fill);
    canvas.drawRRect(
      box,
      Paint()
        ..color = line
        ..style = PaintingStyle.stroke
        ..strokeWidth = s.width * 0.05,
    );
    final h = s.width * 0.2;
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(
          s.width * 0.16,
          s.height - h - s.width * 0.16,
          s.width * 0.68,
          h,
        ),
        Radius.circular(s.width * 0.06),
      ),
      Paint()..color = pillow,
    );
  }

  @override
  bool shouldRepaint(_BerthPainter o) =>
      o.line != line || o.fill != fill || o.pillow != pillow;
}

class _CrossPainter extends CustomPainter {
  const _CrossPainter({
    required this.color,
    required this.centerY,
    required this.size,
  });
  final Color color;
  final double centerY;
  final double size;

  @override
  void paint(Canvas canvas, Size s) {
    final c = Offset(s.width / 2, s.height * centerY);
    final r = size / 2;
    final p = Paint()
      ..color = color
      ..strokeCap = StrokeCap.round
      ..strokeWidth = s.width * 0.05;
    canvas.drawLine(c + Offset(-r, -r), c + Offset(r, r), p);
    canvas.drawLine(c + Offset(r, -r), c + Offset(-r, r), p);
  }

  @override
  bool shouldRepaint(_CrossPainter o) => o.color != color;
}

/// Steering wheel: marks the front of the bus on the driver's side.
class SteeringWheel extends StatelessWidget {
  const SteeringWheel({super.key, this.size = 30});
  final double size;

  @override
  Widget build(BuildContext context) => CustomPaint(
    size: Size.square(size),
    painter: _WheelPainter(AppColors.textGrey.withValues(alpha: 0.6)),
  );
}

class _WheelPainter extends CustomPainter {
  const _WheelPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size s) {
    final c = s.center(Offset.zero);
    final r = s.width / 2;
    final p = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = r * 0.2;
    canvas.drawCircle(c, r * 0.88, p);
    canvas.drawLine(
      c + Offset(-r * .8, -r * .05),
      c + Offset(r * .8, -r * .05),
      p,
    );
    canvas.drawLine(c, c + Offset(0, r * .82), p);
    canvas.drawCircle(c, r * 0.28, Paint()..color = color);
  }

  @override
  bool shouldRepaint(_WheelPainter o) => o.color != color;
}
