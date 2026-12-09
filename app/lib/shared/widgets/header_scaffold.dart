import 'package:flutter/material.dart';

import '../../core/network/account_api.dart';

import '../../core/theme/app_colors.dart';
import 'brand_logo.dart';

/// Har screen ka blue gradient header (logo + title + bus art) aur
/// uske upar overlap hota hua content - mockups jaisa.
class HeaderScaffold extends StatelessWidget {
  final String title;
  final String? subtitle;
  final Widget? subtitleWidget;
  final List<Widget> children;
  final Widget? bottomBar;
  final Widget? bottomNav;
  final bool showBack;
  final bool showMenu;
  final bool showBell;
  final Widget? headerExtra;
  final double headerHeight;
  final Widget? stickyTop;

  const HeaderScaffold({
    super.key,
    required this.title,
    this.subtitle,
    this.subtitleWidget,
    required this.children,
    this.bottomBar,
    this.bottomNav,
    this.showBack = true,
    this.showMenu = false,
    this.showBell = false,
    this.headerExtra,
    this.headerHeight = 200,
    this.stickyTop,
  });

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.of(context).padding.top;
    return Scaffold(
      bottomNavigationBar: bottomBar ?? bottomNav,
      body: SingleChildScrollView(
        child: Stack(
          children: [
            AppHeader(
              title: title,
              subtitle: subtitle,
              subtitleWidget: subtitleWidget,
              showBack: showBack,
              showMenu: showMenu,
              showBell: showBell,
              extra: headerExtra,
              height: headerHeight + top,
            ),
            Padding(
              padding: EdgeInsets.only(top: headerHeight + top - 26),
              child: Container(
                decoration: BoxDecoration(
                  color: AppColors.background,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
                ),
                padding: const EdgeInsets.fromLTRB(14, 14, 14, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: children,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class AppHeader extends StatelessWidget {
  final String title;
  final String? subtitle;
  final Widget? subtitleWidget;
  final bool showBack;
  final bool showMenu;
  final bool showBell;
  final Widget? extra;
  final double height;

  const AppHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.subtitleWidget,
    this.showBack = true,
    this.showMenu = false,
    this.showBell = false,
    this.extra,
    required this.height,
  });

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.of(context).padding.top;
    return Container(
      constraints: BoxConstraints(minHeight: height),
      width: double.infinity,
      decoration: const BoxDecoration(gradient: AppColors.headerGradient),
      child: Stack(
        children: [
          const Positioned.fill(child: HeaderArt()),
          Padding(
            padding: EdgeInsets.fromLTRB(16, top + 6, 16, 30),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  height: 44,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      Align(
                        alignment: Alignment.centerLeft,
                        child: showBack
                            ? IconButton(
                                onPressed: () => Navigator.maybePop(context),
                                icon: const Icon(
                                  Icons.arrow_back,
                                  color: Colors.white,
                                  size: 26,
                                ),
                              )
                            : showMenu
                            ? IconButton(
                                onPressed: () {},
                                icon: const Icon(
                                  Icons.menu,
                                  color: Colors.white,
                                  size: 28,
                                ),
                              )
                            : const SizedBox(),
                      ),
                      const BrandLogo(size: 24),
                      if (showBell)
                        Align(
                          alignment: Alignment.centerRight,
                          child: BellIcon(
                            onTap: () =>
                                Navigator.pushNamed(context, '/notifications'),
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                Padding(
                  padding: const EdgeInsets.only(right: 56),
                  child: Text(
                    title,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 24,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.3,
                    ),
                  ),
                ),
                if (subtitle != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 4, right: 72),
                    child: Text(
                      subtitle!,
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.85),
                        fontSize: 13,
                        height: 1.35,
                      ),
                    ),
                  ),
                ?subtitleWidget,
                ?extra,
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class BellIcon extends StatelessWidget {
  final VoidCallback onTap;
  final Color color;
  const BellIcon({super.key, required this.onTap, this.color = Colors.white});

  @override
  Widget build(BuildContext context) {
    return IconButton(
      onPressed: onTap,
      icon: Stack(
        clipBehavior: Clip.none,
        children: [
          Icon(Icons.notifications_none_rounded, color: color, size: 28),
          // Red dot only when there are unread notifications.
          ValueListenableBuilder<int>(
            valueListenable: AccountApi.unread,
            builder: (_, n, _) => n <= 0
                ? const SizedBox.shrink()
                : Positioned(
                    right: 2,
                    top: 1,
                    child: Container(
                      width: 9,
                      height: 9,
                      decoration: const BoxDecoration(
                        color: AppColors.red,
                        shape: BoxShape.circle,
                      ),
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}

/// Header ke right side me road + bus art (image ke bina, sirf shapes se).
class HeaderArt extends StatelessWidget {
  const HeaderArt({super.key, this.showBus = true});

  /// Off where the screen shows its own (animated) bus instead.
  final bool showBus;

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Positioned(
          right: -30,
          bottom: -10,
          child: Container(
            width: 220,
            height: 90,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.07),
              borderRadius: const BorderRadius.only(
                topLeft: Radius.circular(200),
              ),
            ),
          ),
        ),
        // A large, faint bus as a watermark: brand feel without crowding the title.
        if (showBus)
          Positioned(
            right: -22,
            bottom: 18,
            child: Transform.rotate(
              angle: -0.12,
              child: Icon(
                Icons.directions_bus_filled_rounded,
                size: 132,
                color: Colors.white.withValues(alpha: 0.10),
              ),
            ),
          ),
      ],
    );
  }
}
