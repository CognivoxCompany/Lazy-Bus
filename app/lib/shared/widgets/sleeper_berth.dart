import 'package:flutter/material.dart';

/// A sleeper berth on the seat map, drawn as a bed from above: pillow at the
/// head, berth number on the mattress, folded blanket at the foot.
class SleeperBerth extends StatelessWidget {
  const SleeperBerth({
    super.key,
    required this.color,
    required this.border,
    required this.accent,
    required this.child,
    this.selected = false,
  });

  static const double height = 112;

  /// Mattress colour and outline.
  final Color color;
  final Color border;

  /// Pillow and blanket colour.
  final Color accent;

  /// Berth number, or the mark of a booked berth.
  final Widget child;
  final bool selected;

  @override
  Widget build(BuildContext context) {
    return AnimatedContainer(
      duration: const Duration(milliseconds: 180),
      height: height,
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: border, width: 1.5),
        boxShadow: selected
            ? [
                BoxShadow(
                  color: color.withValues(alpha: 0.35),
                  blurRadius: 8,
                  offset: const Offset(0, 3),
                ),
              ]
            : null,
      ),
      child: Column(
        children: [
          // Pillow
          Container(
            margin: const EdgeInsets.fromLTRB(12, 8, 12, 0),
            height: 18,
            decoration: BoxDecoration(
              color: accent,
              borderRadius: BorderRadius.circular(7),
              border: Border.all(color: border),
            ),
          ),
          Expanded(child: Center(child: child)),
          // Blanket with its turned-down edge
          Container(
            height: 30,
            decoration: BoxDecoration(
              color: accent,
              border: Border(top: BorderSide(color: border, width: 1.5)),
              borderRadius: const BorderRadius.vertical(
                bottom: Radius.circular(10),
              ),
            ),
            alignment: Alignment.topCenter,
            child: Container(
              margin: const EdgeInsets.only(top: 5),
              height: 1.5,
              color: border,
            ),
          ),
        ],
      ),
    );
  }
}
