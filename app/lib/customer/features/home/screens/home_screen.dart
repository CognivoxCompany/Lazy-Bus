import 'package:flutter/material.dart';

import '../../../../core/auth/session.dart';
import '../../../../core/network/account_api.dart';
import '../../../../core/network/catalog_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/animated_header_bus.dart';
import '../../../../shared/widgets/brand_logo.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/city_picker.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class HomeScreen extends StatefulWidget {
  final ValueChanged<int> onTabSelect;
  const HomeScreen({super.key, required this.onTabSelect});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _draft = BookingDraft.instance;
  int _bannerPage = 0;

  HomeData? _home;

  // Icons/colours for the popular-route cards (cycled).
  static const _routeArt = [
    (Icons.account_balance, Color(0xFFE38B2C)),
    (Icons.mosque, Color(0xFF6C8FC7)),
    (Icons.castle, Color(0xFFC9A15A)),
    (Icons.temple_hindu, Color(0xFFE91E63)),
    (Icons.landscape, Color(0xFF00897B)),
  ];

  // "Recommended for you": routes near the customer's saved address.
  List<PopularRouteInfo> _recommended = const [];
  String _nearPlace = '';
  bool _noAddress = false;

  @override
  void initState() {
    super.initState();
    _loadHome();
    _loadRecommended();
    Session.instance.addListener(_onSession);
  }

  // Logging in / out changes which address (if any) we can use.
  bool _wasLoggedIn = Session.instance.isLoggedIn;
  void _onSession() {
    if (Session.instance.isLoggedIn == _wasLoggedIn) return;
    _wasLoggedIn = Session.instance.isLoggedIn;
    _loadRecommended();
  }

  @override
  void dispose() {
    Session.instance.removeListener(_onSession);
    super.dispose();
  }

  /// Uses the default saved address (else the first one).
  Future<void> _loadRecommended() async {
    if (!Session.instance.isLoggedIn) {
      if (mounted) setState(() => _noAddress = true);
      return;
    }
    try {
      final list = await AccountApi.instance.addresses();
      if (!mounted) return;
      if (list.isEmpty) {
        setState(() {
          _noAddress = true;
          _recommended = const [];
        });
        return;
      }
      final a = list.firstWhere((x) => x.isDefault, orElse: () => list.first);
      final routes = await CatalogApi.instance.recommended([
        a.city,
        a.landmark,
        ...a.line1.split(','),
        a.state,
      ]);
      if (!mounted) return;
      setState(() {
        _noAddress = false;
        _recommended = routes;
        _nearPlace = a.city.isNotEmpty ? a.city : a.state;
      });
    } catch (_) {
      // Optional section: the rest of Home works without it.
    }
  }

  Future<void> _addAddress() async {
    await Navigator.pushNamed(context, '/saved-addresses');
    _loadRecommended();
  }

  Future<void> _loadHome() async {
    try {
      final home = await CatalogApi.instance.home();
      if (!mounted) return;
      setState(() {
        _home = home;
        _bannerPage = 0;
      });
    } catch (_) {
      // Home still works offline: search uses the city picker's own retry.
    }
  }

  List<Coupon> get _offers => _home?.offers ?? const [];
  List<PopularRouteInfo> get _popular => _home?.popularRoutes ?? const [];

  Future<void> _pickCity(bool isFrom) async {
    final picked = await pickCity(
      context,
      isFrom: isFrom,
      from: isFrom || _draft.from.isEmpty ? null : _draft.from,
    );
    if (picked != null) {
      setState(() {
        if (isFrom) {
          _draft.from = picked;
        } else {
          _draft.to = picked;
        }
      });
    }
  }

  void _searchBuses() {
    final msg = _draft.from.isEmpty || _draft.to.isEmpty
        ? context.l10n.pickFromTo
        : _draft.from == _draft.to
        ? context.l10n.fromToDifferent
        : null;
    if (msg != null) {
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(msg)));
      return;
    }
    Navigator.pushNamed(context, '/buses');
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _draft.date,
      firstDate: DateTime(2025),
      lastDate: DateTime(2028),
    );
    if (picked != null) setState(() => _draft.date = picked);
  }

  String _fmtDate(DateTime d) {
    return prettyDate(apiDate(d));
  }

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.of(context).padding.top;
    return Scaffold(
      backgroundColor: AppColors.background,
      body: SingleChildScrollView(
        child: Stack(
          children: [
            // Blue header
            Container(
              height: 205 + top,
              width: double.infinity,
              decoration: const BoxDecoration(
                gradient: AppColors.headerGradient,
              ),
              child: Stack(
                children: [
                  const Positioned.fill(child: HeaderArt(showBus: false)),
                  // Big faint bus behind "Hello, Traveller" (text stays in front).
                  Positioned(
                    left: 120,
                    top: top + 34,
                    child: const IgnorePointer(
                      child: HeaderBusArt(size: 128, opacity: 0.15),
                    ),
                  ),
                  // Bus drives in the strip between the greeting and the
                  // search card, so it never covers text or buttons.
                  Positioned(
                    left: 0,
                    right: 0,
                    top: top + 152 - 46,
                    child: const IgnorePointer(
                      child: AnimatedHeaderBus(size: 42),
                    ),
                  ),
                  Padding(
                    padding: EdgeInsets.fromLTRB(12, top + 6, 12, 20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            IconButton(
                              onPressed: () =>
                                  Navigator.pushNamed(context, '/settings'),
                              icon: const Icon(
                                Icons.menu,
                                color: Colors.white,
                                size: 28,
                              ),
                            ),
                            const SizedBox(width: 4),
                            const BrandLogo(size: 25),
                            const Spacer(),
                            BellIcon(
                              onTap: () => Navigator.pushNamed(
                                context,
                                '/notifications',
                              ),
                            ),
                            GestureDetector(
                              onTap: () => widget.onTabSelect(4),
                              // Shows the photo uploaded in Profile; updates
                              // as soon as it changes.
                              child: ListenableBuilder(
                                listenable: Session.instance,
                                builder: (_, _) {
                                  final photo = Session.instance.photoUrl;
                                  return CircleAvatar(
                                    radius: 19,
                                    backgroundColor: Colors.white,
                                    child: CircleAvatar(
                                      radius: 17,
                                      backgroundColor: AppColors.tint,
                                      foregroundImage: photo.isEmpty
                                          ? null
                                          : NetworkImage(photo),
                                      onForegroundImageError: photo.isEmpty
                                          ? null
                                          : (_, _) {},
                                      child: Icon(
                                        Icons.person,
                                        color: AppColors.primaryDark,
                                        size: 22,
                                      ),
                                    ),
                                  );
                                },
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 6),
                          child: Text(
                            context.l10n.helloName(Session.instance.firstName),
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 25,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        Padding(
                          padding: EdgeInsets.symmetric(horizontal: 6),
                          child: Text(
                            context.l10n.homeSubtitle,
                            style: TextStyle(
                              color: Colors.white70,
                              fontSize: 13,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            // Body overlapping header
            Padding(
              padding: EdgeInsets.fromLTRB(14, 152 + top, 14, 24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Search Card
                  AppCard(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(
                              Icons.directions_bus_rounded,
                              color: AppColors.primary,
                              size: 24,
                            ),
                            const SizedBox(width: 8),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  context.l10n.bookBusTickets,
                                  style: TextStyle(
                                    fontSize: 17,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                Container(
                                  margin: const EdgeInsets.only(top: 3),
                                  width: 48,
                                  height: 2.5,
                                  color: AppColors.orange,
                                ),
                              ],
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Stack(
                          alignment: Alignment.center,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: _cityBox(
                                    context.l10n.from,
                                    _draft.from,
                                    () => _pickCity(true),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: _cityBox(
                                    context.l10n.to,
                                    _draft.to,
                                    () => _pickCity(false),
                                  ),
                                ),
                              ],
                            ),
                            InkWell(
                              onTap: () => setState(() {
                                final t = _draft.from;
                                _draft.from = _draft.to;
                                _draft.to = t;
                              }),
                              child: Container(
                                width: 34,
                                height: 34,
                                decoration: BoxDecoration(
                                  color: AppColors.surface,
                                  shape: BoxShape.circle,
                                  border: Border.all(color: AppColors.border),
                                  boxShadow: [
                                    BoxShadow(
                                      color: Colors.black.withValues(
                                        alpha: 0.08,
                                      ),
                                      blurRadius: 6,
                                    ),
                                  ],
                                ),
                                child: const Icon(
                                  Icons.swap_horiz,
                                  color: AppColors.primary,
                                  size: 20,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Row(
                          children: [
                            Expanded(
                              flex: 5,
                              child: InkWell(
                                onTap: _pickDate,
                                borderRadius: BorderRadius.circular(12),
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 9,
                                  ),
                                  decoration: BoxDecoration(
                                    color: AppColors.background,
                                    borderRadius: BorderRadius.circular(12),
                                    border: Border.all(color: AppColors.border),
                                  ),
                                  child: Row(
                                    children: [
                                      Icon(
                                        Icons.calendar_month_outlined,
                                        size: 20,
                                        color: AppColors.textDark,
                                      ),
                                      const SizedBox(width: 8),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              context.l10n.journeyDate,
                                              style: TextStyle(
                                                fontSize: 11,
                                                color: AppColors.textGrey,
                                              ),
                                            ),
                                            Text(
                                              _fmtDate(_draft.date),
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: const TextStyle(
                                                fontSize: 12.5,
                                                fontWeight: FontWeight.w800,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              flex: 5,
                              child: GradientButton(
                                label: context.l10n.searchBuses,
                                icon: Icons.search,
                                height: 48,
                                fontSize: 14.5,
                                onTap: _searchBuses,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),

                  // Quick Actions
                  Row(
                    children: [
                      _quickTile(
                        Icons.confirmation_number_outlined,
                        context.l10n.navMyBookings,
                        AppColors.primary,
                        () => widget.onTabSelect(2),
                      ),
                      _quickTile(
                        Icons.local_offer_outlined,
                        context.l10n.navOffers,
                        AppColors.orange,
                        () => widget.onTabSelect(3),
                      ),
                      _quickTile(
                        Icons.headset_mic_outlined,
                        context.l10n.helpSupport,
                        AppColors.primary,
                        () => Navigator.pushNamed(context, '/help'),
                      ),
                      if (CatalogApi.instance.referral.value.enabled)
                        _quickTile(
                          Icons.groups_outlined,
                          context.l10n.referEarn,
                          const Color(0xFFE91E63),
                          () => Navigator.pushNamed(context, '/refer'),
                        ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Offer Banner Slider
                  if (_offers.isNotEmpty) ...[
                    SizedBox(
                      height: 132,
                      child: PageView.builder(
                        itemCount: _offers.length,
                        onPageChanged: (i) => setState(() => _bannerPage = i),
                        itemBuilder: (_, i) {
                          final c = _offers[i];
                          return Container(
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              gradient: AppColors.headerGradient,
                              borderRadius: BorderRadius.circular(18),
                            ),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      RichText(
                                        text: TextSpan(
                                          style: const TextStyle(
                                            fontSize: 22,
                                            fontWeight: FontWeight.w900,
                                            color: Colors.white,
                                          ),
                                          children: [
                                            TextSpan(
                                              text: context.l10n.flatPrefix,
                                            ),
                                            TextSpan(
                                              text: c.title.replaceFirst(
                                                context.l10n.flatPrefix,
                                                '',
                                              ),
                                              style: const TextStyle(
                                                color: AppColors.orange,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                      Text(
                                        c.description,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          color: Colors.white70,
                                          fontSize: 12.5,
                                        ),
                                      ),
                                      const SizedBox(height: 8),
                                      Row(
                                        children: [
                                          Text(
                                            context.l10n.useCode,
                                            style: TextStyle(
                                              color: Colors.white,
                                              fontSize: 12,
                                            ),
                                          ),
                                          Container(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 10,
                                              vertical: 4,
                                            ),
                                            decoration: BoxDecoration(
                                              color: AppColors.orange,
                                              borderRadius:
                                                  BorderRadius.circular(6),
                                            ),
                                            child: Text(
                                              c.code,
                                              style: TextStyle(
                                                color: AppColors.primaryDark,
                                                fontWeight: FontWeight.w900,
                                                fontSize: 12,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                                const Icon(
                                  Icons.directions_bus_filled_rounded,
                                  size: 72,
                                  color: Colors.white70,
                                ),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: List.generate(
                        _offers.length,
                        (i) => Container(
                          margin: const EdgeInsets.symmetric(horizontal: 3),
                          width: 8,
                          height: 8,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: _bannerPage == i
                                ? AppColors.orange
                                : AppColors.border,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                  ],

                  // Recommended for you (from the saved address)
                  if (_recommended.isNotEmpty) ...[
                    SectionTitle(
                      context.l10n.recommendedForYou,
                      icon: Icons.near_me_rounded,
                    ),
                    Padding(
                      padding: const EdgeInsets.only(left: 4, bottom: 8),
                      child: Text(
                        context.l10n.busesNearPlace(_nearPlace),
                        style: TextStyle(
                          fontSize: 12.5,
                          color: AppColors.textGrey,
                        ),
                      ),
                    ),
                    _routeList(_recommended, near: true),
                    const SizedBox(height: 12),
                  ] else if (_noAddress) ...[
                    AppCard(
                      onTap: _addAddress,
                      color: AppColors.tint,
                      padding: const EdgeInsets.all(12),
                      child: Row(
                        children: [
                          Container(
                            width: 42,
                            height: 42,
                            decoration: const BoxDecoration(
                              color: Colors.white,
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(
                              Icons.add_location_alt_rounded,
                              color: AppColors.primary,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  context.l10n.addAddressForBuses,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w800,
                                    fontSize: 14.5,
                                  ),
                                ),
                                Text(
                                  context.l10n.addAddressForBusesSub,
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: AppColors.textGrey,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const Icon(
                            Icons.chevron_right,
                            color: AppColors.primary,
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 4),
                  ],

                  // Popular Routes
                  if (_popular.isNotEmpty) ...[
                    SectionTitle(
                      context.l10n.popularRoutes,
                      icon: Icons.local_fire_department_rounded,
                      action: context.l10n.viewAll,
                      onAction: () => widget.onTabSelect(1),
                    ),
                    _routeList(_popular),
                    const SizedBox(height: 12),
                  ],

                  // Trending Offers
                  SectionTitle(
                    context.l10n.trendingOffers,
                    icon: Icons.card_giftcard_rounded,
                    action: context.l10n.viewAll,
                    onAction: () => widget.onTabSelect(3),
                  ),
                  AppCard(
                    color: AppColors.pinkLight,
                    borderColor: AppColors.pinkBorder,
                    onTap: () => widget.onTabSelect(3),
                    padding: const EdgeInsets.all(12),
                    child: Row(
                      children: [
                        Icon(
                          Icons.confirmation_number,
                          color: Color(0xFFE91E63),
                          size: 34,
                        ),
                        SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                context.l10n.newUserOffer,
                                style: TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 15,
                                ),
                              ),
                              Text(
                                context.l10n.newUserOfferDesc,
                                style: TextStyle(
                                  fontSize: 12.5,
                                  color: AppColors.textGrey,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Icon(Icons.chevron_right, color: Color(0xFFE91E63)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// Horizontal list of route cards (photo, route, fare; for recommended
  /// routes also the stop near the customer).
  Widget _routeList(List<PopularRouteInfo> routes, {bool near = false}) {
    return SizedBox(
      height: near ? 172 : 152,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: routes.length,
        separatorBuilder: (_, _) => const SizedBox(width: 10),
        itemBuilder: (_, i) {
          final r = routes[i];
          final art = _routeArt[i % _routeArt.length];
          return SizedBox(
            width: 148,
            child: AppCard(
              margin: EdgeInsets.zero,
              padding: EdgeInsets.zero,
              onTap: () {
                _draft.from = r.from;
                _draft.to = r.to;
                Navigator.pushNamed(context, '/buses');
              },
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // The route's bus photo (admin → Buses); the icon while it loads or if there is none.
                  ClipRRect(
                    borderRadius: const BorderRadius.vertical(
                      top: Radius.circular(15),
                    ),
                    child: Container(
                      height: 84,
                      width: double.infinity,
                      color: art.$2.withValues(alpha: 0.16),
                      child: r.imageUrl == null
                          ? Icon(art.$1, color: art.$2, size: 38)
                          : Image.network(
                              r.imageUrl!,
                              fit: BoxFit.cover,
                              cacheWidth: 400,
                              loadingBuilder: (_, child, p) => p == null
                                  ? child
                                  : Icon(art.$1, color: art.$2, size: 38),
                              errorBuilder: (_, _, _) =>
                                  Icon(art.$1, color: art.$2, size: 38),
                            ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(8),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${r.from} → ${r.to}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 13.5,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          context.l10n.fareOnwards(rupee(r.fromFare)),
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: AppColors.primary,
                          ),
                        ),
                        if (near && r.nearStop != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 3),
                            child: Row(
                              children: [
                                const Icon(
                                  Icons.place_rounded,
                                  size: 12,
                                  color: AppColors.green,
                                ),
                                const SizedBox(width: 2),
                                Expanded(
                                  child: Text(
                                    context.l10n.boardAt(r.nearStop!),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 11,
                                      color: AppColors.green,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _cityBox(String label, String value, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
        decoration: BoxDecoration(
          color: AppColors.background,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppColors.border),
        ),
        child: Row(
          children: [
            Icon(
              Icons.location_on_outlined,
              color: AppColors.textDark,
              size: 20,
            ),
            const SizedBox(width: 6),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: TextStyle(fontSize: 11, color: AppColors.textGrey),
                  ),
                  Text(
                    value.isEmpty ? context.l10n.selectCity : value,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 13.5,
                      fontWeight: value.isEmpty
                          ? FontWeight.w600
                          : FontWeight.w800,
                      color: value.isEmpty ? AppColors.textGrey : null,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _quickTile(
    IconData icon,
    String label,
    Color color,
    VoidCallback onTap,
  ) {
    return Expanded(
      child: AppCard(
        onTap: onTap,
        margin: const EdgeInsets.symmetric(horizontal: 3),
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 4),
        radius: 14,
        child: Column(
          children: [
            Icon(icon, color: color, size: 28),
            const SizedBox(height: 6),
            FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                label,
                style: const TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
