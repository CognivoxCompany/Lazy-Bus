import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../core/theme/app_colors.dart';
import '../../core/auth/login_gate.dart';
import '../../core/auth/session.dart';
import '../../core/push/push_service.dart';
import '../features/bookings/screens/my_bookings_screen.dart';
import '../features/home/screens/home_screen.dart';
import '../features/offers/screens/offers_screen.dart';
import '../features/profile/screens/profile_screen.dart';
import '../features/search/screens/search_buses_screen.dart';
import '../../l10n/l10n.dart';

class MainShell extends StatefulWidget {
  final int initialIndex;
  const MainShell({super.key, this.initialIndex = 0});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  late int _index;

  @override
  void initState() {
    super.initState();
    _index = widget.initialIndex;
    // A notification tap that launched the app opens its ticket now.
    WidgetsBinding.instance.addPostFrameCallback(
      (_) => PushService.instance.openPending(),
    );
  }

  /// Bumped after a login from here, so the tabs reload with the account.
  int _gen = 0;

  Future<void> _switchTab(int i) async {
    if ((i == 2 || i == 4) && !Session.instance.isLoggedIn) {
      final ok = await LoginGate.ensure(
        context,
        i == 2
            ? context.l10n.loginToSeeBookings
            : context.l10n.loginToSeeProfile,
      );
      if (!ok || !mounted) return;
      setState(() {
        _gen++;
        _index = i;
      });
      return;
    }
    setState(() => _index = i);
  }

  DateTime? _lastBack;

  /// Android back on the tabs: other tab → Home; on Home, press twice to leave.
  void _onBack() {
    if (_index != 0) {
      _switchTab(0);
      return;
    }
    final now = DateTime.now();
    if (_lastBack != null &&
        now.difference(_lastBack!) < const Duration(seconds: 2)) {
      SystemNavigator.pop();
      return;
    }
    _lastBack = now;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(context.l10n.pressBackToExit),
          duration: const Duration(seconds: 2),
        ),
      );
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      HomeScreen(key: ValueKey('home$_gen'), onTabSelect: _switchTab),
      const SearchBusesScreen(inShell: true),
      Session.instance.isLoggedIn
          ? MyBookingsScreen(key: ValueKey('bk$_gen'), inShell: true)
          : const SizedBox.shrink(),
      const OffersScreen(),
      Session.instance.isLoggedIn
          ? ProfileScreen(key: ValueKey('pr$_gen'), onTabSelect: _switchTab)
          : const SizedBox.shrink(),
    ];

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _onBack();
      },
      child: Scaffold(
        body: IndexedStack(index: _index, children: pages),
        bottomNavigationBar: CustomerBottomNav(
          currentIndex: _index,
          onTap: _switchTab,
        ),
      ),
    );
  }
}

class CustomerBottomNav extends StatelessWidget {
  final int currentIndex;
  final ValueChanged<int> onTap;
  const CustomerBottomNav({
    super.key,
    required this.currentIndex,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final t = context.l10n;
    final items = [
      (Icons.home_rounded, Icons.home_outlined, t.navHome),
      (Icons.search_rounded, Icons.search_rounded, t.navSearch),
      (
        Icons.confirmation_number_rounded,
        Icons.confirmation_number_outlined,
        t.navMyBookings,
      ),
      (Icons.local_offer_rounded, Icons.local_offer_outlined, t.navOffers),
      (Icons.person_rounded, Icons.person_outline_rounded, t.navProfile),
    ];

    return Container(
      decoration: BoxDecoration(
        color: AppColors.surface,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 12,
            offset: const Offset(0, -2),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
          child: Row(
            children: List.generate(items.length, (i) {
              final active = i == currentIndex;
              final item = items[i];
              return Expanded(
                child: InkWell(
                  onTap: () => onTap(i),
                  borderRadius: BorderRadius.circular(14),
                  child: Container(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    decoration: BoxDecoration(
                      color: active ? AppColors.tint : Colors.transparent,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Stack(
                          clipBehavior: Clip.none,
                          children: [
                            Icon(
                              active ? item.$1 : item.$2,
                              color: active
                                  ? AppColors.primary
                                  : AppColors.textDark,
                              size: 23,
                            ),
                            if (i == 3)
                              Positioned(
                                right: -3,
                                top: -2,
                                child: Container(
                                  width: 8,
                                  height: 8,
                                  decoration: const BoxDecoration(
                                    color: AppColors.red,
                                    shape: BoxShape.circle,
                                  ),
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text(
                          item.$3,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: active
                                ? FontWeight.w800
                                : FontWeight.w500,
                            color: active
                                ? AppColors.primary
                                : AppColors.textDark,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
      ),
    );
  }
}
