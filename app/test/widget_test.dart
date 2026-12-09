import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lazybus/app.dart';
import 'package:lazybus/customer/features/auth/screens/login_screen.dart';
import 'package:lazybus/customer/features/auth/screens/otp_screen.dart';
import 'package:lazybus/customer/features/booking/screens/boarding_point_screen.dart';
import 'package:lazybus/customer/features/booking/screens/booking_success_screen.dart';
import 'package:lazybus/customer/features/booking/screens/booking_summary_screen.dart';
import 'package:lazybus/customer/features/booking/screens/e_ticket_screen.dart';
import 'package:lazybus/customer/features/booking/screens/passenger_details_screen.dart';
import 'package:lazybus/customer/features/booking/screens/payment_screen.dart';
import 'package:lazybus/customer/features/booking/screens/seat_selection_screen.dart';
import 'package:lazybus/customer/features/bookings/screens/booking_history_screen.dart';
import 'package:lazybus/customer/features/notifications/screens/notifications_screen.dart';
import 'package:lazybus/customer/features/referral/screens/refer_earn_screen.dart';
import 'package:lazybus/customer/features/search/screens/available_buses_screen.dart';
import 'package:lazybus/customer/features/search/screens/bus_details_screen.dart';
import 'package:lazybus/customer/features/settings/screens/settings_screen.dart';
import 'package:lazybus/customer/features/support/screens/help_support_screen.dart';
import 'package:lazybus/customer/routes/main_shell.dart';
import 'package:lazybus/l10n/l10n.dart';

void main() {
  testWidgets('LazyBus customer UI renders splash screen', (tester) async {
    await tester.pumpWidget(const LazyBusApp());
    expect(find.text('Loading...'), findsOneWidget);
    await tester.pump(const Duration(seconds: 3));
  });

  final screens = <String, Widget>{
    'LoginScreen': const LoginScreen(),
    'OtpScreen': const OtpScreen(args: OtpArgs(email: 'test@example.com')),
    'MainShell': const MainShell(),
    'AvailableBusesScreen': const AvailableBusesScreen(),
    'BusDetailsScreen': const BusDetailsScreen(),
    'SeatSelectionScreen': const SeatSelectionScreen(),
    'BoardingPointScreen': const BoardingPointScreen(),
    'PassengerDetailsScreen': const PassengerDetailsScreen(),
    'BookingSummaryScreen': const BookingSummaryScreen(),
    'PaymentScreen': const PaymentScreen(),
    'BookingSuccessScreen': const BookingSuccessScreen(),
    'ETicketScreen': const ETicketScreen(),
    'BookingHistoryScreen': const BookingHistoryScreen(),
    'NotificationsScreen': const NotificationsScreen(),
    'SettingsScreen': const SettingsScreen(),
    'HelpSupportScreen': const HelpSupportScreen(),
    'ReferEarnScreen': const ReferEarnScreen(),
  };

  for (final locale in const [Locale('en'), Locale('hi')]) {
    for (final entry in screens.entries) {
      testWidgets(
        '${entry.key} (${locale.languageCode}) renders without overflow',
        (tester) async {
          tester.view.physicalSize = const Size(390, 844);
          tester.view.devicePixelRatio = 1.0;
          addTearDown(tester.view.resetPhysicalSize);
          addTearDown(tester.view.resetDevicePixelRatio);

          await tester.pumpWidget(
            MaterialApp(
              locale: locale,
              supportedLocales: AppLocalizations.supportedLocales,
              localizationsDelegates: AppLocalizations.localizationsDelegates,
              home: entry.value,
            ),
          );
          await tester.pump();
        },
      );
    }
  }
}
