import 'package:flutter/material.dart';

import '../../../../core/auth/session.dart';
import '../../../../core/constants/app_constants.dart';
import '../../../../core/network/account_api.dart';
import '../../../../core/settings/app_prefs.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../profile/widgets/edit_profile_sheet.dart';
import '../widgets/login_activity_sheet.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool _push = true;
  bool _email = true;
  bool _sms = true;
  bool _changePwd = true;
  bool _biometric = false;
  final _session = Session.instance;

  @override
  void initState() {
    super.initState();
    _session.addListener(_refresh);
    _loadPrefs();
  }

  @override
  void dispose() {
    _session.removeListener(_refresh);
    super.dispose();
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  Future<void> _loadPrefs() async {
    try {
      final p = await AccountApi.instance.notificationPrefs();
      if (!mounted) return;
      setState(() {
        _push = p['push'] ?? true;
        _email = p['email'] ?? true;
        _sms = p['sms'] ?? true;
      });
    } catch (_) {}
  }

  /// Saves one notification switch; puts it back if the save fails.
  Future<void> _setPref(String key, bool on) async {
    void apply(bool v) => setState(() {
      if (key == 'push') _push = v;
      if (key == 'email') _email = v;
      if (key == 'sms') _sms = v;
    });
    apply(on);
    try {
      await AccountApi.instance.setNotificationPref(key, on);
    } catch (e) {
      if (!mounted) return;
      apply(!on);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  void _note(String msg) => ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(msg)));

  /// Settings → Theme: Light / Dark / follow the phone.
  Future<void> _pickTheme() async {
    final current = AppPrefs.instance.theme.value;
    final picked = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      backgroundColor: AppColors.surface,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Padding(
              padding: EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Text(
                'Theme',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
              ),
            ),
            RadioGroup<String>(
              groupValue: current,
              onChanged: (v) => Navigator.pop(ctx, v),
              child: Column(
                children: [
                  for (final t in AppPrefs.themes)
                    RadioListTile<String>(
                      value: t,
                      secondary: Icon(
                        switch (t) {
                          'dark' => Icons.dark_mode_outlined,
                          'system' => Icons.phone_android,
                          _ => Icons.light_mode_outlined,
                        },
                        color: AppColors.primary,
                      ),
                      title: Text(
                        AppPrefs.themeLabel(t),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: t == 'system'
                          ? const Text('Light or dark, same as your phone')
                          : null,
                    ),
                ],
              ),
            ),
            const SizedBox(height: 8),
          ],
        ),
      ),
    );
    if (picked == null || picked == current) return;
    try {
      await AppPrefs.instance.setTheme(picked);
    } catch (_) {
      if (mounted) {
        _note('Theme changed on this phone, but it could not be saved to your account.');
      }
    }
  }

  /// Settings → Font Size: Small / Medium / Large, applied to the whole app.
  Future<void> _pickFontSize() async {
    final current = AppPrefs.instance.fontSize.value;
    final picked = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      backgroundColor: AppColors.surface,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Padding(
              padding: EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Text(
                'Font Size',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
              ),
            ),
            RadioGroup<String>(
              groupValue: current,
              onChanged: (v) => Navigator.pop(ctx, v),
              child: Column(
                children: [
                  for (final size in AppPrefs.fontSizes)
                    RadioListTile<String>(
                      value: size,
                      title: Text(
                        AppPrefs.labelFor(size),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text(
                        'Book your bus ticket in a few taps',
                        // Preview of this size next to the current one.
                        textScaler: TextScaler.linear(
                          AppPrefs.scaleFor(size) / AppPrefs.scaleFor(current),
                        ),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 8),
          ],
        ),
      ),
    );
    if (picked == null || picked == current) return;
    try {
      await AppPrefs.instance.setFontSize(picked);
    } catch (_) {
      if (mounted) {
        _note(
          'Font size changed on this phone, but it could not be saved to your account.',
        );
      }
    }
  }

  Future<void> _editProfile() async {
    final saved = await showEditProfileSheet(context);
    if (saved == true && mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Profile updated')));
    }
  }

  @override
  Widget build(BuildContext context) {
    final photo = _session.photoUrl;
    return HeaderScaffold(
      title: 'Settings',
      subtitle: 'Manage your app preferences',
      headerHeight: 185,
      children: [
        AppCard(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              CircleAvatar(
                radius: 26,
                backgroundColor: AppColors.tint,
                foregroundImage: photo.isEmpty ? null : NetworkImage(photo),
                child: Icon(
                  Icons.person,
                  color: AppColors.primaryDark,
                  size: 30,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            _session.displayName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 16,
                            ),
                          ),
                        ),
                        const SizedBox(width: 4),
                        if (_session.user?['isEmailVerified'] == true)
                          const Icon(
                            Icons.verified,
                            color: AppColors.primary,
                            size: 16,
                          ),
                      ],
                    ),
                    Text(
                      _session.phone.isEmpty
                          ? 'Mobile number not added'
                          : _session.phone,
                      style: const TextStyle(fontSize: 12),
                    ),
                    Text(
                      _session.email,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 11.5,
                        color: AppColors.textGrey,
                      ),
                    ),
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
                  onTap: _editProfile,
                ),
              ),
            ],
          ),
        ),
        SectionTitle(
          'Account',
          icon: Icons.person_outline,
          iconColor: AppColors.primaryDark,
        ),
        AppCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              MenuTile(
                dense: true,
                icon: Icons.person_outline,
                title: 'Personal Information',
                subtitle: 'View and update your personal details',
                onTap: _editProfile,
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.groups_outlined,
                iconColor: AppColors.purple,
                title: 'Saved Passengers',
                subtitle: 'Manage your frequent travelers',
                onTap: () => Navigator.pushNamed(context, '/saved-passengers'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.location_on_outlined,
                iconColor: AppColors.green,
                title: 'Saved Addresses',
                subtitle: 'Manage your boarding & dropping locations',
                onTap: () => Navigator.pushNamed(context, '/saved-addresses'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.credit_card_outlined,
                iconColor: AppColors.orange,
                title: 'Payment Methods',
                subtitle: 'UPI, Cards, Net Banking and Wallets',
                onTap: () => Navigator.pushNamed(context, '/payment-methods'),
              ),
            ],
          ),
        ),
        SectionTitle(
          'App Preferences',
          icon: Icons.settings_outlined,
          iconColor: AppColors.primaryDark,
        ),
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
                trailing: const Text(
                  'English >',
                  style: TextStyle(fontWeight: FontWeight.w600),
                ),
                onTap: () => _note('Hindi and more languages are coming soon.'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.light_mode_outlined,
                iconColor: AppColors.orange,
                title: 'Theme',
                subtitle: 'Light / Dark mode',
                trailing: ValueListenableBuilder<String>(
                  valueListenable: AppPrefs.instance.theme,
                  builder: (_, t, _) => Text(
                    '${AppPrefs.themeLabel(t)} >',
                    style: const TextStyle(fontWeight: FontWeight.w600),
                  ),
                ),
                onTap: _pickTheme,
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.text_fields,
                iconColor: AppColors.primary,
                title: 'Font Size',
                subtitle: 'Adjust text size for better readability',
                trailing: ValueListenableBuilder<String>(
                  valueListenable: AppPrefs.instance.fontSize,
                  builder: (_, size, _) => Text(
                    '${AppPrefs.labelFor(size)} >',
                    style: const TextStyle(fontWeight: FontWeight.w600),
                  ),
                ),
                onTap: _pickFontSize,
              ),
            ],
          ),
        ),
        SectionTitle(
          'Notifications',
          icon: Icons.notifications_none,
          iconColor: AppColors.primaryDark,
        ),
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
                  onChanged: (v) => _setPref('push', v),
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
                  onChanged: (v) => _setPref('email', v),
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
                  onChanged: (v) => _setPref('sms', v),
                ),
              ),
            ],
          ),
        ),
        SectionTitle(
          'Security',
          icon: Icons.shield_outlined,
          iconColor: AppColors.primaryDark,
        ),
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
                onTap: () => showLoginActivity(context),
              ),
            ],
          ),
        ),
        SectionTitle(
          'Support & Legal',
          icon: Icons.info_outline,
          iconColor: AppColors.primaryDark,
        ),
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
                onTap: () => Navigator.pushNamed(
                  context,
                  '/static',
                  arguments: 'Terms & Conditions',
                ),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.privacy_tip_outlined,
                iconColor: AppColors.green,
                title: 'Privacy Policy',
                subtitle: 'How we protect your data',
                onTap: () => Navigator.pushNamed(
                  context,
                  '/static',
                  arguments: 'Privacy Policy',
                ),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.info_outline,
                iconColor: AppColors.orange,
                title: 'About ${AppConstants.appName}',
                subtitle: 'App version and more information',
                trailing: Text(
                  '${AppConstants.version} >',
                  style: TextStyle(fontSize: 12, color: AppColors.textGrey),
                ),
                onTap: () => Navigator.pushNamed(
                  context,
                  '/static',
                  arguments: 'About Us',
                ),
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
          borderColor: AppColors.redBorder,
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
                  context,
                  '/login',
                  (_) => false,
                );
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
              const Text(
                'Type DELETE to confirm',
                style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 6),
              TextField(
                controller: ctrl,
                autofocus: true,
                textCapitalization: TextCapitalization.characters,
                decoration: const InputDecoration(
                  hintText: 'DELETE',
                  isDense: true,
                  border: OutlineInputBorder(),
                ),
                onChanged: (_) => setLocal(() {}),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel'),
            ),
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
        const SnackBar(content: Text('Your account has been deleted.')),
      );
      Navigator.pushNamedAndRemoveUntil(context, '/login', (_) => false);
    } catch (e) {
      messenger.showSnackBar(SnackBar(content: Text('$e')));
    }
  }
}
