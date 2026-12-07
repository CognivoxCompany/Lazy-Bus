import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class ReferEarnScreen extends StatelessWidget {
  const ReferEarnScreen({super.key});

  @override
  Widget build(BuildContext context) {
    const code = 'LAZYBUS100';
    return HeaderScaffold(
      title: 'Refer & Earn',
      subtitle: 'Invite your friends, they book and you both earn rewards!',
      headerHeight: 195,
      children: [
        AppCard(
          color: const Color(0xFFEDE8FC),
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Invite Friends &\nEarn Rewards!',
                        style: TextStyle(
                            fontSize: 20, fontWeight: FontWeight.w900)),
                    SizedBox(height: 6),
                    Text(
                      'Get ₹100 in your wallet for every friend who makes their first bus booking.',
                      style: TextStyle(fontSize: 12.5),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              Container(
                width: 78,
                height: 78,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.7),
                  borderRadius: BorderRadius.circular(18),
                ),
                child: const Icon(Icons.card_giftcard_rounded,
                    color: AppColors.purple, size: 48),
              ),
            ],
          ),
        ),
        AppCard(
          padding: const EdgeInsets.all(14),
          child: Column(
            children: [
              Row(
                children: [
                  Expanded(
                    flex: 6,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Your Referral Code',
                            style: TextStyle(
                                fontSize: 12, color: AppColors.textGrey)),
                        const SizedBox(height: 4),
                        InkWell(
                          onTap: () {
                            Clipboard.setData(const ClipboardData(text: code));
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                  content: Text('Referral code copied!')),
                            );
                          },
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 12, vertical: 9),
                            decoration: BoxDecoration(
                              color: AppColors.background,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                  color: AppColors.primary,
                                  style: BorderStyle.solid),
                            ),
                            child: const Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Flexible(
                                  child: Text(code,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                          fontSize: 16,
                                          fontWeight: FontWeight.w900)),
                                ),
                                SizedBox(width: 4),
                                Icon(Icons.copy,
                                    color: AppColors.primary, size: 18),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    flex: 4,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Your Earnings',
                            style: TextStyle(
                                fontSize: 12, color: AppColors.textGrey)),
                        SizedBox(height: 6),
                        Row(
                          children: [
                            Icon(Icons.account_balance_wallet_outlined,
                                color: AppColors.green),
                            SizedBox(width: 6),
                            Text('₹500',
                                style: TextStyle(
                                    fontSize: 22,
                                    fontWeight: FontWeight.w900,
                                    color: AppColors.green)),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              GradientButton.blue(
                label: 'Invite Friends Now',
                icon: Icons.share_outlined,
                height: 46,
                fontSize: 15,
                onTap: () => showComingSoon(context, 'Invite share'),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(child: _shareIcon(Icons.chat, 'WhatsApp', AppColors.green)),
                  Expanded(child: _shareIcon(Icons.send, 'Telegram', const Color(0xFF0088CC))),
                  Expanded(child: _shareIcon(Icons.link, 'Link', AppColors.primary)),
                  Expanded(child: _shareIcon(Icons.person_outline, 'Contacts', AppColors.orange)),
                  Expanded(child: _shareIcon(Icons.more_horiz, 'More', AppColors.textGrey)),
                ],
              ),
            ],
          ),
        ),
        const SectionTitle('How It Works?'),
        AppCard(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
          child: Row(
            children: [
              _step(Icons.person_add_outlined, '1. Invite',
                  'Share your referral code or link', AppColors.purple),
              const Icon(Icons.arrow_forward, size: 16),
              _step(Icons.directions_bus_outlined, '2. Friend Books',
                  'Friend completes first bus booking', AppColors.primary),
              const Icon(Icons.arrow_forward, size: 16),
              _step(Icons.card_giftcard_outlined, '3. Earn Rewards',
                  'You both get ₹100 in wallet', AppColors.green),
            ],
          ),
        ),
        const SectionTitle('Your Referral Stats'),
        const Row(
          children: [
            StatBox(
              icon: Icons.groups,
              value: '5',
              label: 'Friends Invited',
              color: AppColors.primary,
              bg: AppColors.tint,
            ),
            StatBox(
              icon: Icons.local_offer,
              value: '4',
              label: 'Bookings',
              color: AppColors.green,
              bg: AppColors.greenLight,
            ),
            StatBox(
              icon: Icons.monetization_on,
              value: '₹500',
              label: 'Total Earned',
              color: AppColors.orange,
              bg: AppColors.orangeLight,
            ),
          ],
        ),
        const SizedBox(height: 10),
        const SectionTitle('Rewards History'),
        AppCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              MenuTile(
                dense: true,
                icon: Icons.card_giftcard,
                title: 'Reward Earned',
                subtitle: "For Rahul Kumar's first booking",
                trailing: const Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text('+₹100',
                        style: TextStyle(
                            color: AppColors.green,
                            fontWeight: FontWeight.w900,
                            fontSize: 15)),
                    Text('28 Nov 2026',
                        style:
                            TextStyle(fontSize: 11, color: AppColors.textGrey)),
                  ],
                ),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.card_giftcard,
                title: 'Reward Earned',
                subtitle: "For Anjali Singh's first booking",
                trailing: const Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text('+₹100',
                        style: TextStyle(
                            color: AppColors.green,
                            fontWeight: FontWeight.w900,
                            fontSize: 15)),
                    Text('25 Nov 2026',
                        style:
                            TextStyle(fontSize: 11, color: AppColors.textGrey)),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _shareIcon(IconData icon, String label, Color color) {
    return Column(
      children: [
        CircleAvatar(
          radius: 18,
          backgroundColor: color.withValues(alpha: 0.14),
          child: Icon(icon, color: color, size: 19),
        ),
        const SizedBox(height: 4),
        Text(label, style: const TextStyle(fontSize: 10.5)),
      ],
    );
  }

  Widget _step(IconData icon, String title, String sub, Color c) {
    return Expanded(
      child: Column(
        children: [
          CircleAvatar(
            radius: 18,
            backgroundColor: c.withValues(alpha: 0.12),
            child: Icon(icon, color: c, size: 20),
          ),
          const SizedBox(height: 6),
          Text(title,
              textAlign: TextAlign.center,
              style: const TextStyle(
                  fontSize: 11.5, fontWeight: FontWeight.w800)),
          Text(sub,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 10, color: AppColors.textGrey)),
        ],
      ),
    );
  }
}
