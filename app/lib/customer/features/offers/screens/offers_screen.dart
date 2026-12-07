import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class OffersScreen extends StatelessWidget {
  const OffersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return HeaderScaffold(
      title: 'Offers & Coupons',
      subtitle: 'Save more on every bus ticket booking',
      showBack: false,
      showMenu: true,
      showBell: true,
      headerHeight: 190,
      children: [
        ...DummyData.coupons.map((c) => AppCard(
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
                    child: const Icon(Icons.local_offer_rounded,
                        color: AppColors.orange, size: 30),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(c.title,
                            style: const TextStyle(
                                fontSize: 16.5, fontWeight: FontWeight.w800)),
                        Text(c.description,
                            style: const TextStyle(
                                fontSize: 12.5, color: AppColors.textGrey)),
                        const SizedBox(height: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: AppColors.tint,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text('Code: ${c.code}',
                              style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  color: AppColors.primary,
                                  fontSize: 12)),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () {
                      Clipboard.setData(ClipboardData(text: c.code));
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('Coupon ${c.code} copied!')),
                      );
                    },
                    icon: const Icon(Icons.copy_rounded,
                        color: AppColors.primary),
                  ),
                ],
              ),
            )),
        const SizedBox(height: 6),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: const Color(0xFFEBE7FC),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Refer & Earn ₹100',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900)),
              const SizedBox(height: 4),
              const Text(
                  'Invite your friends to LazyBus and earn ₹100 on their first booking.',
                  style: TextStyle(fontSize: 13, color: AppColors.textGrey)),
              const SizedBox(height: 12),
              GradientButton.blue(
                label: 'Invite Friends Now',
                icon: Icons.share_outlined,
                height: 44,
                fontSize: 14.5,
                onTap: () => Navigator.pushNamed(context, '/refer'),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
