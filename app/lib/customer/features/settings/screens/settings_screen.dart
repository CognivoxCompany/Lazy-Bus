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
import '../../../../l10n/l10n.dart';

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
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Text(
                context.l10n.theme,
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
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
                        themeName(context, t),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: t == 'system'
                          ? Text(context.l10n.themeSystemSub)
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
        _note(context.l10n.themeSaveFailed);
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
            Padding(
              padding: EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Text(
                context.l10n.fontSize,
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
                        _fontLabel(size),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text(
                        context.l10n.fontPreview,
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
          context.l10n.fontNotSaved,
        );
      }
    }
  }

  String _fontLabel(String size) => switch (size) {
        'small' => context.l10n.fontSmall,
        'large' => context.l10n.fontLarge,
        _ => context.l10n.fontMedium,
      };

  /// Settings → Language: English / हिन्दी, applied to the whole app at once.
  Future<void> _pickLanguage() async {
    final current = AppPrefs.instance.language.value;
    final picked = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      backgroundColor: AppColors.surface,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Text(
                context.l10n.language,
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
              ),
            ),
            RadioGroup<String>(
              groupValue: current,
              onChanged: (v) => Navigator.pop(ctx, v),
              child: Column(
                children: [
                  for (final code in AppPrefs.languages)
                    RadioListTile<String>(
                      value: code,
                      title: Text(
                        AppPrefs.languageName(code),
                        style: const TextStyle(fontWeight: FontWeight.w700),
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
      await AppPrefs.instance.setLanguage(picked);
    } catch (_) {
      if (mounted) _note(context.l10n.languageNotSaved);
    }
  }

  Future<void> _editProfile() async {
    final saved = await showEditProfileSheet(context);
    if (saved == true && mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(context.l10n.profileUpdated)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final photo = _session.photoUrl;
    return HeaderScaffold(
      title: context.l10n.settings,
      subtitle: context.l10n.settingsSub,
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
                          ? context.l10n.mobileNotAdded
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
                  label: context.l10n.editProfile,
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
          context.l10n.account,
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
                title: context.l10n.personalInformation,
                subtitle: context.l10n.personalInfoSub,
                onTap: _editProfile,
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.groups_outlined,
                iconColor: AppColors.purple,
                title: context.l10n.savedPassengers,
                subtitle: context.l10n.manageFrequentTravelers,
                onTap: () => Navigator.pushNamed(context, '/saved-passengers'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.location_on_outlined,
                iconColor: AppColors.green,
                title: context.l10n.savedAddresses,
                subtitle: context.l10n.manageLocations,
                onTap: () => Navigator.pushNamed(context, '/saved-addresses'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.credit_card_outlined,
                iconColor: AppColors.orange,
                title: context.l10n.paymentMethods,
                subtitle: context.l10n.paymentMethodsSub,
                onTap: () => Navigator.pushNamed(context, '/payment-methods'),
              ),
            ],
          ),
        ),
        SectionTitle(
          context.l10n.appPreferences,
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
                title: context.l10n.language,
                subtitle: context.l10n.languageSub,
                trailing: ValueListenableBuilder<String>(
                  valueListenable: AppPrefs.instance.language,
                  builder: (_, code, _) => Text(
                    '${AppPrefs.languageName(code)} >',
                    style: const TextStyle(fontWeight: FontWeight.w600),
                  ),
                ),
                onTap: _pickLanguage,
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.light_mode_outlined,
                iconColor: AppColors.orange,
                title: context.l10n.theme,
                subtitle: context.l10n.themeSub,
                trailing: ValueListenableBuilder<String>(
                  valueListenable: AppPrefs.instance.theme,
                  builder: (_, t, _) => Text(
                    '${themeName(context, t)} >',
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
                title: context.l10n.fontSize,
                subtitle: context.l10n.fontSizeSub,
                trailing: ValueListenableBuilder<String>(
                  valueListenable: AppPrefs.instance.fontSize,
                  builder: (_, size, _) => Text(
                    '${_fontLabel(size)} >',
                    style: const TextStyle(fontWeight: FontWeight.w600),
                  ),
                ),
                onTap: _pickFontSize,
              ),
            ],
          ),
        ),
        SectionTitle(
          context.l10n.notifications,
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
                title: context.l10n.pushNotifications,
                subtitle: context.l10n.pushNotificationsSub,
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
                title: context.l10n.emailNotifications,
                subtitle: context.l10n.emailNotificationsSub,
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
                title: context.l10n.smsNotifications,
                subtitle: context.l10n.smsNotificationsSub,
                trailing: Switch(
                  value: _sms,
                  onChanged: (v) => _setPref('sms', v),
                ),
              ),
            ],
          ),
        ),
        SectionTitle(
          context.l10n.security,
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
                title: context.l10n.changePassword,
                subtitle: context.l10n.changePasswordSub,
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
                title: context.l10n.biometricLogin,
                subtitle: context.l10n.biometricLoginSub,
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
                title: context.l10n.loginActivity,
                subtitle: context.l10n.loginActivitySub,
                onTap: () => showLoginActivity(context),
              ),
            ],
          ),
        ),
        SectionTitle(
          context.l10n.supportLegal,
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
                title: context.l10n.helpSupport,
                subtitle: context.l10n.helpSupportSub,
                onTap: () => Navigator.pushNamed(context, '/help'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.description_outlined,
                iconColor: AppColors.primary,
                title: context.l10n.termsConditions,
                subtitle: context.l10n.termsSub,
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
                title: context.l10n.privacyPolicy,
                subtitle: context.l10n.privacySub,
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
                title: context.l10n.aboutApp(AppConstants.appName),
                subtitle: context.l10n.aboutAppSub,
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
            title: context.l10n.deleteAccount,
            subtitle: context.l10n.deleteAccountSub,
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
            title: context.l10n.logout,
            subtitle: context.l10n.logoutSub,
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
          title: Text(context.l10n.deleteAccountQ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                context.l10n.deleteAccountBody,
                style: TextStyle(fontSize: 13.5),
              ),
              const SizedBox(height: 12),
              Text(
                context.l10n.typeDeleteToConfirm,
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
              child: Text(context.l10n.cancel),
            ),
            TextButton(
              onPressed: ctrl.text.trim().toUpperCase() == 'DELETE'
                  ? () => Navigator.pop(ctx, true)
                  : null,
              style: TextButton.styleFrom(foregroundColor: AppColors.red),
              child: Text(context.l10n.delete),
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
        SnackBar(content: Text(context.l10n.accountDeleted)),
      );
      Navigator.pushNamedAndRemoveUntil(context, '/login', (_) => false);
    } catch (e) {
      messenger.showSnackBar(SnackBar(content: Text('$e')));
    }
  }
}
