import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lazybus/shared/widgets/animated_header_bus.dart';

double busLeft(WidgetTester tester) =>
    tester.getTopLeft(find.byIcon(Icons.directions_bus_filled_rounded)).dx;

Future<void> pumpBus(WidgetTester tester, double width) async {
  await tester.pumpWidget(MaterialApp(
    home: Scaffold(
      body: Align(
        alignment: Alignment.topLeft,
        child: SizedBox(width: width, child: const AnimatedHeaderBus(size: 38)),
      ),
    ),
  ));
}

void main() {
  for (final width in [320.0, 412.0, 600.0]) {
    testWidgets('bus cycle on a $width px wide screen', (tester) async {
      await pumpBus(tester, width);
      final centre = (width - 38) / 2;

      // Parked at the centre for the first 1.5 s.
      expect(busLeft(tester), closeTo(centre, 0.5));
      await tester.pump(const Duration(milliseconds: 1400));
      expect(busLeft(tester), closeTo(centre, 0.5));

      // Driving right.
      await tester.pump(const Duration(milliseconds: 900)); // t = 2.3 s
      expect(busLeft(tester), greaterThan(centre + 5));

      // Fully off the right edge.
      await tester.pump(const Duration(milliseconds: 800)); // t = 3.1 s
      expect(busLeft(tester), greaterThanOrEqualTo(width));

      // Re-entering from the left, still left of centre.
      await tester.pump(const Duration(milliseconds: 600)); // t = 3.7 s
      expect(busLeft(tester), lessThan(centre));

      // Back at the centre, then the loop repeats.
      await tester.pump(const Duration(milliseconds: 1300)); // t = 5.0 s
      expect(busLeft(tester), closeTo(centre, 0.5));
      await tester.pump(const Duration(milliseconds: 1000)); // next cycle, parked
      expect(busLeft(tester), closeTo(centre, 0.5));

      expect(tester.takeException(), isNull); // no overflow
    });
  }

  testWidgets('controller is disposed with the widget', (tester) async {
    await pumpBus(tester, 360);
    await tester.pumpWidget(const SizedBox());
    expect(tester.takeException(), isNull);
  });
}
