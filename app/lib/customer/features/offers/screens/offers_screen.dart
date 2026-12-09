import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/network/booking_api.dart';
import '../../../../core/network/catalog_api.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class OffersScreen extends StatefulWidget {
  const OffersScreen({super.key});

  @override
  State<OffersScreen> createState() => _OffersScreenState();
}

class _OffersScreenState extends State<OffersScreen> {
  List<OfferInfo>? _offers;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _offers = null;
      _error = null;
    });
    try {
      final list = await BookingApi.instance.offers();
      if (mounted) setState(() => _offers = list);
    } catch (e) {
      if (mounted) setState(() => _error = '$e');
    }
  }

  String _terms(OfferInfo c) => [
    if (c.offerText.isNotEmpty && c.offerText != c.text) c.offerText,
    if (c.minBookingAmount > 0)
      context.l10n.minBooking(rupee(c.minBookingAmount)),
    if (c.validTo.isNotEmpty) context.l10n.validTill(dayMonthYear(c.validTo)),
    if (c.newUsersOnly) context.l10n.newUsersOnly,
  ].join(' • ');

  Widget _status(IconData icon, String text, {bool retry = false}) => AppCard(
    child: Column(
      children: [
        Icon(icon, size: 40, color: AppColors.textGrey),
        const SizedBox(height: 8),
        Text(text, textAlign: TextAlign.center),
        if (retry)
          TextButton.icon(
            onPressed: _load,
            icon: const Icon(Icons.refresh),
            label: Text(context.l10n.tryAgain),
          ),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) {
    final offers = _offers;
    return HeaderScaffold(
      title: context.l10n.offersCoupons,
      subtitle: context.l10n.offersSub,
      showBack: false,
      showMenu: true,
      showBell: true,
      headerHeight: 190,
      children: [
        if (_error != null)
          _status(Icons.cloud_off_outlined, _error!, retry: true)
        else if (offers == null)
          const Padding(
            padding: EdgeInsets.all(40),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (offers.isEmpty)
          _status(Icons.local_offer_outlined, context.l10n.noOffersCheckBack)
        else
          ...offers.map(
            (c) => AppCard(
              padding: const EdgeInsets.all(14),
              child: Row(
                children: [
                  Container(
                    width: 56,
                    height: 56,
                    decoration: BoxDecoration(
                      color: AppColors.orangeLight,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Icon(
                      Icons.local_offer_rounded,
                      color: AppColors.orange,
                      size: 30,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          c.title,
                          style: const TextStyle(
                            fontSize: 16.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        Text(
                          c.text,
                          style: TextStyle(
                            fontSize: 12.5,
                            color: AppColors.textGrey,
                          ),
                        ),
                        if (_terms(c).isNotEmpty)
                          Text(
                            _terms(c),
                            style: TextStyle(
                              fontSize: 11.5,
                              color: AppColors.textGrey,
                            ),
                          ),
                        const SizedBox(height: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.tint,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            context.l10n.codeValue(c.code),
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              color: AppColors.primary,
                              fontSize: 12,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () {
                      Clipboard.setData(ClipboardData(text: c.code));
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(context.l10n.couponCopied(c.code)),
                        ),
                      );
                    },
                    icon: const Icon(
                      Icons.copy_rounded,
                      color: AppColors.primary,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ValueListenableBuilder<ReferralInfo>(
          valueListenable: CatalogApi.instance.referral,
          builder: (context, ref, _) => !ref.enabled
              ? const SizedBox.shrink()
              : Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppColors.purpleLight,
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          context.l10n.referEarnReward(
                            referralRewardText(context, ref.you),
                          ),
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          context.l10n.inviteFriendsDescReward(
                            referralRewardText(context, ref.you),
                          ),
                          style: TextStyle(
                            fontSize: 13,
                            color: AppColors.textGrey,
                          ),
                        ),
                        const SizedBox(height: 12),
                        GradientButton.blue(
                          label: context.l10n.inviteFriendsNow,
                          icon: Icons.share_outlined,
                          height: 44,
                          fontSize: 14.5,
                          onTap: () => Navigator.pushNamed(context, '/refer'),
                        ),
                      ],
                    ),
                  ),
                ),
        ),
      ],
    );
  }
}
