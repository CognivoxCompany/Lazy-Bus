import 'package:flutter/material.dart';

import 'core/auth/login_gate.dart';
import 'core/auth/session.dart';
import 'core/push/push_service.dart';
import 'core/settings/app_prefs.dart';
import 'core/constants/app_constants.dart';
import 'core/theme/app_colors.dart';
import 'core/theme/app_theme.dart';
import 'l10n/l10n.dart';
import 'customer/features/auth/screens/forgot_password_screen.dart';
import 'customer/features/auth/screens/login_screen.dart';
import 'customer/features/auth/screens/complete_profile_screen.dart';
import 'customer/features/auth/screens/otp_screen.dart';
import 'customer/features/auth/screens/splash_screen.dart';
import 'customer/features/booking/screens/boarding_point_screen.dart';
import 'customer/features/booking/screens/booking_success_screen.dart';
import 'customer/features/booking/screens/booking_summary_screen.dart';
import 'customer/features/booking/screens/e_ticket_screen.dart';
import 'customer/features/booking/screens/passenger_details_screen.dart';
import 'customer/features/booking/screens/payment_screen.dart';
import 'customer/features/booking/screens/seat_selection_screen.dart';
import 'customer/features/bookings/screens/booking_history_screen.dart';
import 'customer/features/notifications/screens/notifications_screen.dart';
import 'customer/features/profile/screens/saved_passengers_screen.dart';
import 'customer/features/profile/screens/saved_addresses_screen.dart';
import 'customer/features/profile/screens/payment_methods_screen.dart';
import 'customer/features/referral/screens/refer_earn_screen.dart';
import 'customer/features/search/screens/available_buses_screen.dart';
import 'customer/features/search/screens/bus_details_screen.dart';
import 'customer/features/search/screens/search_buses_screen.dart';
import 'customer/features/settings/screens/settings_screen.dart';
import 'customer/features/support/screens/help_support_screen.dart';
import 'customer/features/support/screens/static_page_screen.dart';
import 'customer/routes/main_shell.dart';
import 'shared/models/models.dart';

class LazyBusApp extends StatefulWidget {
  const LazyBusApp({super.key});

  @override
  State<LazyBusApp> createState() => _LazyBusAppState();
}

/// Applies Settings → Theme. Screens read [AppColors] while building, so after a
/// change every widget is rebuilt once with the new colours.
class _LazyBusAppState extends State<LazyBusApp> with WidgetsBindingObserver {
  final _prefs = AppPrefs.instance;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _prefs.theme.addListener(_apply);
    _setDark();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _prefs.theme.removeListener(_apply);
    super.dispose();
  }

  /// "Phone setting" follows the phone's dark mode.
  @override
  void didChangePlatformBrightness() {
    if (_prefs.theme.value == 'system') _apply();
  }

  bool _setDark() {
    final t = _prefs.theme.value;
    final dark =
        t == 'dark' ||
        (t == 'system' &&
            WidgetsBinding.instance.platformDispatcher.platformBrightness ==
                Brightness.dark);
    final changed = dark != AppColors.dark;
    AppColors.dark = dark;
    return changed;
  }

  void _apply() {
    if (!_setDark()) return;
    setState(() {});
    WidgetsBinding.instance.addPostFrameCallback((_) {
      void rebuild(Element e) {
        e.markNeedsBuild();
        e.visitChildren(rebuild);
      }

      final root = WidgetsBinding.instance.rootElement;
      if (root != null) rebuild(root);
    });
  }

  @override
  Widget build(BuildContext context) {
    // Settings → Language: the whole app switches as soon as it changes.
    return ValueListenableBuilder<String>(
      valueListenable: AppPrefs.instance.language,
      builder: (context, language, _) => _app(Locale(language)),
    );
  }

  Widget _app(Locale locale) {
    return MaterialApp(
      title: AppConstants.appName,
      locale: locale,
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      debugShowCheckedModeBanner: false,
      navigatorKey: PushService.navigatorKey,
      scaffoldMessengerKey: PushService.messengerKey,
      theme: AppTheme.current,
      // Settings → Font Size, on top of the phone's own text size.
      builder: (context, child) => ValueListenableBuilder<String>(
        valueListenable: AppPrefs.instance.fontSize,
        builder: (context, size, _) {
          final media = MediaQuery.of(context);
          final phone = media.textScaler.scale(1);
          return MediaQuery(
            data: media.copyWith(
              textScaler: TextScaler.linear(phone * AppPrefs.scaleFor(size)),
            ),
            child: child!,
          );
        },
      ),
      initialRoute: '/',
      onGenerateRoute: (settings) {
        Widget page;
        switch (settings.name) {
          case '/':
            page = const SplashScreen();
            break;
          case '/login':
            page = LoginScreen(prompt: settings.arguments as LoginPrompt?);
            break;
          case '/complete-profile':
            page = const CompleteProfileScreen();
            break;
          case '/forgot-password':
            page = const ForgotPasswordScreen();
            break;
          case '/otp':
            final args = settings.arguments;
            page = args is OtpArgs
                ? OtpScreen(args: args)
                : const LoginScreen();
            break;
          case '/home':
            page = const MainShell(initialIndex: 0);
            break;
          case '/my-bookings':
            page = const MainShell(initialIndex: 2);
            break;
          case '/search':
            page = const SearchBusesScreen();
            break;
          case '/buses':
            page = const AvailableBusesScreen();
            break;
          case '/bus-details':
            page = const BusDetailsScreen();
            break;
          case '/seats':
            page = const SeatSelectionScreen();
            break;
          case '/boarding':
            page = const BoardingPointScreen();
            break;
          case '/passenger-details':
            page = const PassengerDetailsScreen();
            break;
          case '/summary':
            page = const BookingSummaryScreen();
            break;
          case '/payment':
            page = const PaymentScreen();
            break;
          case '/booking-success':
            page = BookingSuccessScreen(
              booking: settings.arguments as Booking?,
            );
            break;
          case '/ticket':
            final b = settings.arguments as Booking?;
            page = ETicketScreen(booking: b);
            break;
          case '/history':
            page = const BookingHistoryScreen();
            break;
          case '/notifications':
            page = const NotificationsScreen();
            break;
          case '/saved-passengers':
            page = const SavedPassengersScreen();
            break;
          case '/saved-addresses':
            page = const SavedAddressesScreen();
            break;
          case '/payment-methods':
            page = const PaymentMethodsScreen();
            break;
          case '/settings':
            page = const SettingsScreen();
            break;
          case '/help':
            page = const HelpSupportScreen();
            break;
          case '/refer':
            page = const ReferEarnScreen();
            break;
          case '/static':
            final title = settings.arguments as String? ?? 'About Us';
            page = StaticPageScreen(title: title);
            break;
          default:
            page = const SplashScreen();
        }
        // Pages that need an account: a guest is asked to log in first, then lands there.
        if (_needsLogin.contains(settings.name) &&
            !Session.instance.isLoggedIn) {
          page = _LoginFirst(next: settings);
        }
        return MaterialPageRoute(settings: settings, builder: (_) => page);
      },
    );
  }
}

const _needsLogin = {
  '/notifications',
  '/refer',
  '/history',
  '/saved-passengers',
  '/saved-addresses',
  '/payment-methods',
  '/passenger-details',
  '/summary',
  '/payment',
  '/ticket',
};

/// Opens login (with a note) for a guest; after login replaces itself with the page asked for.
class _LoginFirst extends StatefulWidget {
  const _LoginFirst({required this.next});
  final RouteSettings next;

  @override
  State<_LoginFirst> createState() => _LoginFirstState();
}

class _LoginFirstState extends State<_LoginFirst> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      final booking = const {
        '/passenger-details',
        '/summary',
        '/payment',
      }.contains(widget.next.name);
      final ok = await LoginGate.ensure(
        context,
        booking ? context.l10n.loginToBook : context.l10n.loginToContinue,
      );
      if (!mounted) return;
      if (ok) {
        Navigator.pushReplacementNamed(
          context,
          widget.next.name!,
          arguments: widget.next.arguments,
        );
      } else {
        Navigator.pop(context);
      }
    });
  }

  @override
  Widget build(BuildContext context) =>
      Scaffold(backgroundColor: AppColors.background);
}
