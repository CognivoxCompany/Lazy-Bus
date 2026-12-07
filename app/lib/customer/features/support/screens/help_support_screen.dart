import 'package:flutter/material.dart';
import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class HelpSupportScreen extends StatelessWidget {
  const HelpSupportScreen({super.key});

  void _showFeedbackDialog(BuildContext context) {
    final ctrl = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Send Feedback'),
        content: TextField(
          controller: ctrl,
          maxLines: 3,
          decoration: const InputDecoration(
              hintText: 'Share your experience or suggestions...'),
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Thanks for your feedback!')),
              );
            },
            child: const Text('Submit'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return HeaderScaffold(
      title: 'Help & Support',
      subtitle: "We're here to help you, anytime!",
      headerHeight: 190,
      children: [
        AppCard(
          color: const Color(0xFFEDEFFA),
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              Container(
                width: 60,
                height: 60,
                decoration: const BoxDecoration(
                  color: Colors.white,
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.support_agent_rounded,
                    color: AppColors.primary, size: 38),
              ),
              const SizedBox(width: 14),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('How can we help you?',
                        style: TextStyle(
                            fontSize: 18, fontWeight: FontWeight.w800)),
                    SizedBox(height: 3),
                    Text('Get support for booking, payments, refunds and more.',
                        style: TextStyle(
                            fontSize: 12.5, color: AppColors.textGrey)),
                  ],
                ),
              ),
            ],
          ),
        ),
        Row(
          children: [
            _contactTile(context, Icons.call_outlined, 'Call Us',
                AppConstants.supportPhone, AppColors.primary),
            _contactTile(context, Icons.chat_bubble_outline, 'WhatsApp',
                'Chat with us', AppColors.green),
            _contactTile(context, Icons.email_outlined, 'Email Us',
                AppConstants.supportEmail, AppColors.purple),
            _contactTile(context, Icons.forum_outlined, 'Live Chat',
                '● Available', AppColors.orange),
          ],
        ),
        const SizedBox(height: 12),
        SectionTitle('Frequently Asked Questions (FAQs)',
            action: 'View All', onAction: () {}),
        AppCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: DummyData.faqs.map((f) {
              return ExpansionTile(
                leading: const Icon(Icons.help_outline,
                    color: AppColors.primaryDark),
                title: Text(f[0],
                    style: const TextStyle(
                        fontWeight: FontWeight.w700, fontSize: 13.5)),
                childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                children: [
                  Text(f[1],
                      style: const TextStyle(
                          fontSize: 12.5, color: AppColors.textGrey)),
                ],
              );
            }).toList(),
          ),
        ),
        AppCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              MenuTile(
                dense: true,
                icon: Icons.feedback_outlined,
                iconColor: AppColors.purple,
                title: 'Send Feedback',
                subtitle: 'Share your experience and suggestions',
                onTap: () => _showFeedbackDialog(context),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.business_outlined,
                iconColor: AppColors.primary,
                title: 'About Us',
                subtitle: 'Know more about ${AppConstants.appName}',
                onTap: () => Navigator.pushNamed(context, '/static',
                    arguments: 'About Us'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.verified_user_outlined,
                iconColor: AppColors.green,
                title: 'Privacy Policy',
                subtitle: 'How we collect, use and protect your data',
                onTap: () => Navigator.pushNamed(context, '/static',
                    arguments: 'Privacy Policy'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.description_outlined,
                iconColor: AppColors.primary,
                title: 'Terms & Conditions',
                subtitle: 'Rules and guidelines for using ${AppConstants.appName}',
                onTap: () => Navigator.pushNamed(context, '/static',
                    arguments: 'Terms & Conditions'),
              ),
            ],
          ),
        ),
        AppCard(
          color: const Color(0xFFEDEFFA),
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              const Icon(Icons.assignment_outlined,
                  color: AppColors.primary, size: 36),
              const SizedBox(width: 10),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Still need help?',
                        style: TextStyle(
                            fontWeight: FontWeight.w800, fontSize: 15)),
                    Text('Raise a support request and our team will get back shortly.',
                        style: TextStyle(
                            fontSize: 11.5, color: AppColors.textGrey)),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              SizedBox(
                width: 132,
                child: GradientButton.blue(
                  label: 'Raise Request',
                  icon: Icons.add_circle_outline,
                  height: 40,
                  fontSize: 12,
                  onTap: () => _showFeedbackDialog(context),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _contactTile(BuildContext context, IconData icon, String title,
      String sub, Color color) {
    return Expanded(
      child: AppCard(
        onTap: () => showComingSoon(context, title),
        margin: const EdgeInsets.symmetric(horizontal: 3),
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
        radius: 12,
        child: Column(
          children: [
            Icon(icon, color: color, size: 25),
            const SizedBox(height: 4),
            Text(title,
                style: const TextStyle(
                    fontWeight: FontWeight.w800, fontSize: 11.5)),
            Text(sub,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                    fontSize: 9.5, color: AppColors.textGrey)),
          ],
        ),
      ),
    );
  }
}
