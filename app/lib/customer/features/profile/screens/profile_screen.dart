import 'package:flutter/material.dart';
import '../../../../core/auth/session.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class ProfileScreen extends StatelessWidget {
  final ValueChanged<int>? onTabSelect;
  const ProfileScreen({super.key, this.onTabSelect});

  @override
  Widget build(BuildContext context) {
    return HeaderScaffold(
      title: 'My Profile',
      subtitle: 'Manage your account, bookings and preferences',
      showBack: false,
      showMenu: true,
      showBell: true,
      headerHeight: 190,
      children: [
        AppCard(
          padding: const EdgeInsets.all(14),
          child: Column(
            children: [
              Row(
                children: [
                  Stack(
                    children: [
                      const CircleAvatar(
                        radius: 34,
                        backgroundColor: AppColors.tint,
                        child: Icon(Icons.person,
                            size: 40, color: AppColors.primaryDark),
                      ),
                      Positioned(
                        right: 0,
                        bottom: 0,
                        child: Container(
                          padding: const EdgeInsets.all(4),
                          decoration: const BoxDecoration(
                            color: AppColors.primary,
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(Icons.camera_alt,
                              color: Colors.white, size: 13),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Text(Session.instance.displayName,
                                style: TextStyle(
                                    fontSize: 18, fontWeight: FontWeight.w800)),
                            SizedBox(width: 5),
                            Icon(Icons.verified,
                                color: AppColors.primary, size: 18),
                          ],
                        ),
                        Text((Session.instance.phone.isEmpty ? 'Mobile number not added' : Session.instance.phone),
                            style: TextStyle(fontSize: 13)),
                        Text(Session.instance.email,
                            style: TextStyle(
                                fontSize: 12.5, color: AppColors.textGrey)),
                      ],
                    ),
                  ),
                  SizedBox(
                    width: 102,
                    child: OutlineBtn(
                      label: 'Edit Profile',
                      icon: Icons.edit_outlined,
                      height: 34,
                      fontSize: 12,
                      onTap: () => showComingSoon(context, 'Edit Profile'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              const Row(
                children: [
                  StatBox(
                    icon: Icons.confirmation_number_outlined,
                    value: '24',
                    label: 'Total Bookings',
                    color: AppColors.primary,
                    bg: AppColors.tint,
                  ),
                  StatBox(
                    icon: Icons.check_circle,
                    value: '16',
                    label: 'Completed',
                    color: AppColors.green,
                    bg: AppColors.greenLight,
                  ),
                  StatBox(
                    icon: Icons.calendar_today,
                    value: '5',
                    label: 'Upcoming',
                    color: AppColors.primary,
                    bg: Color(0xFFEDF2FD),
                  ),
                  StatBox(
                    icon: Icons.cancel_outlined,
                    value: '3',
                    label: 'Cancelled',
                    color: AppColors.red,
                    bg: AppColors.redLight,
                  ),
                ],
              ),
            ],
          ),
        ),
        _menuCard(
          Icons.person_outline,
          'Personal Information',
          'Update your name, mobile, email and more',
          () => showComingSoon(context, 'Personal Information'),
        ),
        _menuCard(
          Icons.groups_outlined,
          'Saved Passengers',
          'Manage frequent travellers',
          () => showComingSoon(context, 'Saved Passengers'),
        ),
        _menuCard(
          Icons.location_on_outlined,
          'Saved Addresses',
          'Manage your boarding & dropping locations',
          () => showComingSoon(context, 'Saved Addresses'),
        ),
        _menuCard(
          Icons.credit_card_outlined,
          'Payment Methods',
          'UPI, Cards, Net Banking and Wallets',
          () => showComingSoon(context, 'Payment Methods'),
        ),
        _menuCard(
          Icons.settings_outlined,
          'App Settings',
          'Notifications, language, theme and more',
          () => Navigator.pushNamed(context, '/settings'),
        ),
        _menuCard(
          Icons.verified_user_outlined,
          'Help & Support',
          'Get help, raise a request or chat with us',
          () => Navigator.pushNamed(context, '/help'),
        ),
        _menuCard(
          Icons.description_outlined,
          'Terms & Policies',
          'Privacy Policy, Terms of Use, Cancellation Policy',
          () => Navigator.pushNamed(context, '/static',
              arguments: 'Terms & Conditions'),
        ),
        AppCard(
          padding: EdgeInsets.zero,
          color: Colors.white,
          child: MenuTile(
            icon: Icons.logout_rounded,
            iconColor: AppColors.red,
            titleColor: AppColors.red,
            title: 'Logout',
            subtitle: 'Sign out from your account',
            onTap: () async {
              await Session.instance.logout();
              if (context.mounted) {
                Navigator.pushNamedAndRemoveUntil(
                    context, '/login', (_) => false);
              }
            },
          ),
        ),
      ],
    );
  }

  Widget _menuCard(
      IconData icon, String title, String sub, VoidCallback onTap) {
    return AppCard(
      padding: EdgeInsets.zero,
      margin: const EdgeInsets.only(bottom: 9),
      child: MenuTile(
        icon: icon,
        iconColor: AppColors.primary,
        title: title,
        subtitle: sub,
        onTap: onTap,
      ),
    );
  }
}
