import 'package:flutter/material.dart';
import '../../../../core/auth/session.dart';
import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool _push = true;
  bool _email = true;
  bool _sms = false;
  bool _changePwd = true;
  bool _biometric = false;

  @override
  Widget build(BuildContext context) {
    return HeaderScaffold(
      title: 'Settings',
      subtitle: 'Manage your app preferences',
      headerHeight: 185,
      children: [
        AppCard(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              const CircleAvatar(
                radius: 26,
                backgroundColor: AppColors.tint,
                child: Icon(Icons.person, color: AppColors.primaryDark, size: 30),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(Session.instance.displayName,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                  fontWeight: FontWeight.w800, fontSize: 16)),
                        ),
                        SizedBox(width: 4),
                        Icon(Icons.verified,
                            color: AppColors.primary, size: 16),
                      ],
                    ),
                    Text((Session.instance.phone.isEmpty ? 'Mobile number not added' : Session.instance.phone),
                        style: TextStyle(fontSize: 12)),
                    Text(Session.instance.email,
                        style: TextStyle(
                            fontSize: 11.5, color: AppColors.textGrey)),
                  ],
                ),
              ),
              SizedBox(
                width: 96,
                child: OutlineBtn(
                  label: 'Edit Profile',
                  icon: Icons.edit_outlined,
                  height: 32,
                  fontSize: 11.5,
                  onTap: () => showComingSoon(context, 'Edit Profile'),
                ),
              ),
            ],
          ),
        ),
        const SectionTitle('Account',
            icon: Icons.person_outline, iconColor: AppColors.primaryDark),
        AppCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              MenuTile(
                dense: true,
                icon: Icons.person_outline,
                title: 'Personal Information',
                subtitle: 'View and update your personal details',
                onTap: () => showComingSoon(context, 'Personal Information'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.groups_outlined,
                iconColor: AppColors.purple,
                title: 'Saved Passengers',
                subtitle: 'Manage your frequent travelers',
                onTap: () => showComingSoon(context, 'Saved Passengers'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.location_on_outlined,
                iconColor: AppColors.green,
                title: 'Saved Addresses',
                subtitle: 'Manage your boarding & dropping locations',
                onTap: () => showComingSoon(context, 'Saved Addresses'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.credit_card_outlined,
                iconColor: AppColors.orange,
                title: 'Payment Methods',
                subtitle: 'UPI, Cards, Net Banking and Wallets',
                onTap: () => showComingSoon(context, 'Payment Methods'),
              ),
            ],
          ),
        ),
        const SectionTitle('App Preferences',
            icon: Icons.settings_outlined, iconColor: AppColors.primaryDark),
        AppCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              MenuTile(
                dense: true,
                icon: Icons.language,
                iconColor: AppColors.purple,
                title: 'Language',
                subtitle: 'Choose your preferred language',
                trailing: const Text('English >',
                    style: TextStyle(fontWeight: FontWeight.w600)),
                onTap: () => showComingSoon(context, 'Language selection'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.light_mode_outlined,
                iconColor: AppColors.orange,
                title: 'Theme',
                subtitle: 'Light / Dark mode',
                trailing: const Text('Light >',
                    style: TextStyle(fontWeight: FontWeight.w600)),
                onTap: () => showComingSoon(context, 'Dark theme'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.text_fields,
                iconColor: AppColors.primary,
                title: 'Font Size',
                subtitle: 'Adjust text size for better readability',
                trailing: const Text('Medium >',
                    style: TextStyle(fontWeight: FontWeight.w600)),
                onTap: () => showComingSoon(context, 'Font size'),
              ),
            ],
          ),
        ),
        const SectionTitle('Notifications',
            icon: Icons.notifications_none, iconColor: AppColors.primaryDark),
        AppCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              MenuTile(
                dense: true,
                icon: Icons.notifications_active_outlined,
                iconColor: const Color(0xFFE91E63),
                title: 'Push Notifications',
                subtitle: 'Get booking updates and offers',
                trailing: Switch(
                  value: _push,
                  onChanged: (v) => setState(() => _push = v),
                ),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.email_outlined,
                iconColor: AppColors.purple,
                title: 'Email Notifications',
                subtitle: 'Receive booking confirmations and offers',
                trailing: Switch(
                  value: _email,
                  onChanged: (v) => setState(() => _email = v),
                ),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.sms_outlined,
                iconColor: AppColors.green,
                title: 'SMS Notifications',
                subtitle: 'Get important alerts on your mobile',
                trailing: Switch(
                  value: _sms,
                  onChanged: (v) => setState(() => _sms = v),
                ),
              ),
            ],
          ),
        ),
        const SectionTitle('Security',
            icon: Icons.shield_outlined, iconColor: AppColors.primaryDark),
        AppCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              MenuTile(
                dense: true,
                icon: Icons.lock_outline,
                iconColor: AppColors.primary,
                title: 'Change Password',
                subtitle: 'Update your account password',
                trailing: Switch(
                  value: _changePwd,
                  onChanged: (v) => setState(() => _changePwd = v),
                ),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.fingerprint,
                iconColor: AppColors.purple,
                title: 'Biometric Login',
                subtitle: 'Use fingerprint or face ID',
                trailing: Switch(
                  value: _biometric,
                  onChanged: (v) => setState(() => _biometric = v),
                ),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.history,
                iconColor: AppColors.green,
                title: 'Login Activity',
                subtitle: 'View your recent login sessions',
                onTap: () => showComingSoon(context, 'Login Activity'),
              ),
            ],
          ),
        ),
        const SectionTitle('Support & Legal',
            icon: Icons.info_outline, iconColor: AppColors.primaryDark),
        AppCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              MenuTile(
                dense: true,
                icon: Icons.headset_mic_outlined,
                iconColor: AppColors.purple,
                title: 'Help & Support',
                subtitle: 'Get help, raise a request or chat with us',
                onTap: () => Navigator.pushNamed(context, '/help'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.description_outlined,
                iconColor: AppColors.primary,
                title: 'Terms & Conditions',
                subtitle: 'Read our terms of use',
                onTap: () => Navigator.pushNamed(context, '/static',
                    arguments: 'Terms & Conditions'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.privacy_tip_outlined,
                iconColor: AppColors.green,
                title: 'Privacy Policy',
                subtitle: 'How we protect your data',
                onTap: () => Navigator.pushNamed(context, '/static',
                    arguments: 'Privacy Policy'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.info_outline,
                iconColor: AppColors.orange,
                title: 'About ${AppConstants.appName}',
                subtitle: 'App version and more information',
                trailing: const Text('${AppConstants.version} >',
                    style: TextStyle(fontSize: 12, color: AppColors.textGrey)),
                onTap: () => Navigator.pushNamed(context, '/static',
                    arguments: 'About Us'),
              ),
            ],
          ),
        ),
        AppCard(
          padding: EdgeInsets.zero,
          child: MenuTile(
            dense: true,
            icon: Icons.delete_forever_outlined,
            iconColor: AppColors.red,
            title: 'Delete Account',
            subtitle: 'Permanently remove your account and data',
            onTap: () => _confirmDelete(context),
          ),
        ),
        AppCard(
          padding: EdgeInsets.zero,
          color: AppColors.redLight,
          borderColor: const Color(0xFFF5C2C0),
          child: MenuTile(
            dense: true,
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

  Future<void> _confirmDelete(BuildContext context) async {
    final ctrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => AlertDialog(
          title: const Text('Delete account?'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Your profile, saved passengers, saved addresses and notifications will be deleted and you will be logged out on all devices. '
                'Past tickets are kept only as anonymous records for tax and refunds. This cannot be undone.',
                style: TextStyle(fontSize: 13.5),
              ),
              const SizedBox(height: 12),
              const Text('Type DELETE to confirm',
                  style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
              const SizedBox(height: 6),
              TextField(
                controller: ctrl,
                autofocus: true,
                textCapitalization: TextCapitalization.characters,
                decoration: const InputDecoration(
                    hintText: 'DELETE', isDense: true, border: OutlineInputBorder()),
                onChanged: (_) => setLocal(() {}),
              ),
            ],
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx, false),
                child: const Text('Cancel')),
            TextButton(
              onPressed: ctrl.text.trim().toUpperCase() == 'DELETE'
                  ? () => Navigator.pop(ctx, true)
                  : null,
              style: TextButton.styleFrom(foregroundColor: AppColors.red),
              child: const Text('Delete'),
            ),
          ],
        ),
      ),
    );
    ctrl.dispose();
    if (ok != true || !context.mounted) return;
    final messenger = ScaffoldMessenger.of(context);
    try {
      await Session.instance.deleteAccount();
      if (!context.mounted) return;
      messenger.showSnackBar(
          const SnackBar(content: Text('Your account has been deleted.')));
      Navigator.pushNamedAndRemoveUntil(context, '/login', (_) => false);
    } catch (e) {
      messenger.showSnackBar(SnackBar(content: Text('$e')));
    }
  }
}
