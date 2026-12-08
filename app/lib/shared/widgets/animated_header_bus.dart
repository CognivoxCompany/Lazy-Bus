import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

/// A white bus that waits at the centre, drives out to the right, re-enters
/// from the left and stops at the centre again — on a loop.
///
/// One [AnimationController] drives the whole cycle; positions are worked out
/// from the width given by [LayoutBuilder], so it fits any screen. The bus is
/// clipped to its own box, so it never causes overflow or horizontal scroll.
class AnimatedHeaderBus extends StatefulWidget {
  const AnimatedHeaderBus({
    super.key,
    this.size = 38,
    this.color = Colors.white,
    this.pause = const Duration(milliseconds: 1500),
    this.travel = const Duration(milliseconds: 1500),
    this.hidden = const Duration(milliseconds: 400),
    this.showStopMarker = true,
  });

  /// Icon size of the bus.
  final double size;
  final Color color;

  /// How long the bus waits at the centre.
  final Duration pause;

  /// Time to drive from the centre out of the screen (and back in again).
  final Duration travel;

  /// How long the bus stays out of sight before re-entering.
  final Duration hidden;

  /// Small orange bar under the centre, where the bus stops.
  final bool showStopMarker;

  @override
  State<AnimatedHeaderBus> createState() => _AnimatedHeaderBusState();
}

class _AnimatedHeaderBusState extends State<AnimatedHeaderBus>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double>
  _x; // 0 = centre, 1 = gone right, -1 = waiting left
  late final Animation<double> _motion; // 0 when parked, up to 1 at full speed

  @override
  void initState() {
    super.initState();
    final total = widget.pause + widget.travel + widget.hidden + widget.travel;
    _controller = AnimationController(vsync: this, duration: total);

    final pause = widget.pause.inMilliseconds.toDouble();
    final travel = widget.travel.inMilliseconds.toDouble();
    final hidden = widget.hidden.inMilliseconds.toDouble();

    _x = TweenSequence<double>([
      // 1. parked at the centre
      TweenSequenceItem(tween: ConstantTween(0), weight: pause),
      // 2. pulls away slowly, then speeds out of the right edge
      TweenSequenceItem(
        tween: Tween(
          begin: 0.0,
          end: 1.0,
        ).chain(CurveTween(curve: Curves.easeInCubic)),
        weight: travel,
      ),
      // 3. out of sight for a moment (jumps to the left side, still hidden)
      TweenSequenceItem(tween: ConstantTween(1), weight: hidden),
      // 4. comes in from the left and brakes gently to a stop at the centre
      TweenSequenceItem(
        tween: Tween(
          begin: -1.0,
          end: 0.0,
        ).chain(CurveTween(curve: Curves.easeOutCubic)),
        weight: travel,
      ),
    ]).animate(_controller);

    // Speed feel for the motion trail and the slight lean: rises while
    // leaving (accelerating) and fades while arriving (braking).
    _motion = TweenSequence<double>([
      TweenSequenceItem(tween: ConstantTween(0), weight: pause),
      TweenSequenceItem(
        tween: Tween(
          begin: 0.0,
          end: 1.0,
        ).chain(CurveTween(curve: Curves.easeIn)),
        weight: travel,
      ),
      TweenSequenceItem(tween: ConstantTween(0), weight: hidden),
      TweenSequenceItem(
        tween: Tween(
          begin: 1.0,
          end: 0.0,
        ).chain(CurveTween(curve: Curves.easeOut)),
        weight: travel,
      ),
    ]).animate(_controller);

    _controller.repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final size = widget.size;
    final bus = Icon(
      Icons.directions_bus_filled_rounded,
      size: size,
      color: widget.color,
    );

    return RepaintBoundary(
      child: LayoutBuilder(
        builder: (context, constraints) {
          final width = constraints.maxWidth;
          final centre = (width - size) / 2;
          final offRight = width + 12; // fully past the right edge
          final offLeft = -size - 4; // fully before the left edge

          return ClipRect(
            child: SizedBox(
              width: width,
              height: size + 6,
              child: Stack(
                clipBehavior: Clip.hardEdge,
                children: [
                  if (widget.showStopMarker)
                    Positioned(
                      left: (width - size * 1.3) / 2,
                      bottom: 0,
                      child: Container(
                        width: size * 1.3,
                        height: 3,
                        decoration: BoxDecoration(
                          color: AppColors.orange,
                          borderRadius: BorderRadius.circular(3),
                        ),
                      ),
                    ),
                  AnimatedBuilder(
                    animation: _controller,
                    child: bus,
                    builder: (context, child) {
                      final v = _x.value;
                      final left = v >= 0
                          ? centre + v * (offRight - centre)
                          : centre + v * (centre - offLeft);
                      final m = _motion.value;
                      // Gentle suspension while rolling; still when parked.
                      final bob =
                          math.sin(_controller.value * math.pi * 40) * 0.8 * m;
                      // Nose dips a touch when pulling away, lifts when braking.
                      final leaving =
                          _controller.value <
                          (widget.pause + widget.travel).inMilliseconds /
                              _controller.duration!.inMilliseconds;
                      final lean = (leaving ? 0.035 : -0.035) * m;

                      return Positioned(
                        left: left - _Trail.width, // trail sits behind the bus
                        bottom: 3 + bob,
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _Trail(strength: m, height: size),
                            Transform.rotate(
                              angle: lean,
                              alignment: Alignment.bottomCenter,
                              child: child,
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

/// Faint speed lines behind the bus; invisible when it is parked.
class _Trail extends StatelessWidget {
  const _Trail({required this.strength, required this.height});

  final double strength;
  final double height;

  /// Fixed, so the bus stays put whether or not lines are drawn.
  static const width = 26.0;

  @override
  Widget build(BuildContext context) {
    if (strength < 0.05) return const SizedBox(width: width);
    Widget line(double w, double opacity) => Container(
      width: w * strength,
      height: 2,
      margin: const EdgeInsets.symmetric(vertical: 2.5),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: opacity * strength),
        borderRadius: BorderRadius.circular(2),
      ),
    );
    return SizedBox(
      width: width,
      height: height,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [line(14, 0.35), line(22, 0.5), line(10, 0.3)],
      ),
    );
  }
}
