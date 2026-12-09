import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../../../core/auth/session.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../widgets/edit_profile_sheet.dart';
import '../../../../l10n/l10n.dart';

class ProfileScreen extends StatefulWidget {
  final ValueChanged<int>? onTabSelect;
  const ProfileScreen({super.key, this.onTabSelect});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final _session = Session.instance;
  Map<String, int> _bookings = const {};
  int _savedPassengers = 0;
  int _savedAddresses = 0;
  bool _uploading = false;

  @override
  void initState() {
    super.initState();
    _session.addListener(_refresh);
    _load();
  }

  @override
  void dispose() {
    _session.removeListener(_refresh);
    super.dispose();
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  Future<void> _load() async {
    try {
      final d = await _session.summary();
      if (!mounted) return;
      final b = (d['bookings'] as Map?)?.cast<String, dynamic>() ?? {};
      setState(() {
        _bookings = {
          for (final k in ['all', 'upcoming', 'completed', 'cancelled'])
            k: ((b[k] ?? 0) as num).toInt(),
        };
        _savedPassengers = ((d['savedPassengers'] ?? 0) as num).toInt();
        _savedAddresses = ((d['savedAddresses'] ?? 0) as num).toInt();
      });
    } catch (_) {
      // Stats stay as dashes; the rest of the screen still works.
    }
  }

  void _toast(String msg) => ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(msg)));

  String _stat(String k) => _bookings.isEmpty ? '–' : '${_bookings[k] ?? 0}';

  Future<void> _editProfile() async {
    final saved = await showEditProfileSheet(context);
    if (saved == true && mounted) _toast(context.l10n.profileUpdated);
  }

  Future<void> _photoOptions() async {
    if (_uploading) return;
    final hasPhoto = _session.photoUrl.isNotEmpty;
    final choice = await showModalBottomSheet<String>(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.photo_camera_outlined),
              title: Text(context.l10n.takePhoto),
              onTap: () => Navigator.pop(ctx, 'camera'),
            ),
            ListTile(
              leading: const Icon(Icons.photo_library_outlined),
              title: Text(context.l10n.chooseFromGallery),
              onTap: () => Navigator.pop(ctx, 'gallery'),
            ),
            if (hasPhoto)
              ListTile(
                leading: const Icon(Icons.delete_outline, color: AppColors.red),
                title: Text(
                  context.l10n.removePhoto,
                  style: TextStyle(color: AppColors.red),
                ),
                onTap: () => Navigator.pop(ctx, 'remove'),
              ),
          ],
        ),
      ),
    );
    if (choice == null || !mounted) return;
    setState(() => _uploading = true);
    try {
      if (choice == 'remove') {
        await _session.removePhoto();
        _toast(l10nNow.photoRemoved);
      } else {
        final file = await ImagePicker().pickImage(
          source: choice == 'camera' ? ImageSource.camera : ImageSource.gallery,
          maxWidth: 800,
          maxHeight: 800,
          imageQuality: 85,
        );
        if (file == null) return;
        await _session.uploadPhoto(file.path);
        _toast(l10nNow.photoUpdated);
      }
    } catch (e) {
      _toast('$e');
    } finally {
      if (mounted) setState(() => _uploading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final photo = _session.photoUrl;
    return HeaderScaffold(
      title: context.l10n.myProfile,
      subtitle: context.l10n.myProfileSubtitle,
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
                      CircleAvatar(
                        radius: 34,
                        backgroundColor: AppColors.tint,
                        foregroundImage: photo.isEmpty
                            ? null
                            : NetworkImage(photo),
                        child: _uploading
                            ? const CircularProgressIndicator(strokeWidth: 2)
                            : Icon(
                                Icons.person,
                                size: 40,
                                color: AppColors.primaryDark,
                              ),
                      ),
                      Positioned(
                        right: 0,
                        bottom: 0,
                        child: GestureDetector(
                          onTap: _photoOptions,
                          child: Container(
                            padding: const EdgeInsets.all(4),
                            decoration: const BoxDecoration(
                              color: AppColors.primary,
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(
                              Icons.camera_alt,
                              color: Colors.white,
                              size: 13,
                            ),
                          ),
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
                            Flexible(
                              child: Text(
                                _session.displayName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 18,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                            const SizedBox(width: 5),
                            if (_session.user?['isEmailVerified'] == true)
                              const Icon(
                                Icons.verified,
                                color: AppColors.primary,
                                size: 18,
                              ),
                          ],
                        ),
                        Text(
                          _session.phone.isEmpty
                              ? context.l10n.mobileNotAdded
                              : _session.phone,
                          style: const TextStyle(fontSize: 13),
                        ),
                        Text(
                          _session.email,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 12.5,
                            color: AppColors.textGrey,
                          ),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(
                    width: 102,
                    child: OutlineBtn(
                      label: context.l10n.editProfile,
                      icon: Icons.edit_outlined,
                      height: 34,
                      fontSize: 12,
                      onTap: _editProfile,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  StatBox(
                    icon: Icons.confirmation_number_outlined,
                    value: _stat('all'),
                    label: context.l10n.totalBookings,
                    color: AppColors.primary,
                    bg: AppColors.background,
                  ),
                  StatBox(
                    icon: Icons.check_circle,
                    value: _stat('completed'),
                    label: context.l10n.statusCompleted,
                    color: AppColors.green,
                    bg: AppColors.background,
                  ),
                  StatBox(
                    icon: Icons.calendar_today,
                    value: _stat('upcoming'),
                    label: context.l10n.statusUpcoming,
                    color: AppColors.primary,
                    bg: AppColors.background,
                  ),
                  StatBox(
                    icon: Icons.cancel_outlined,
                    value: _stat('cancelled'),
                    label: context.l10n.statusCancelled,
                    color: AppColors.red,
                    bg: AppColors.background,
                  ),
                ],
              ),
            ],
          ),
        ),
        _group(context.l10n.account, [
          _menuCard(
            Icons.person_outline,
            context.l10n.personalInformation,
            context.l10n.personalInfoProfileSub,
            _editProfile,
          ),
          _menuCard(
            Icons.groups_outlined,
            context.l10n.savedPassengers,
            _savedPassengers > 0
                ? context.l10n.savedTravellersCount('$_savedPassengers')
                : context.l10n.manageFrequentTravellers,
            () async {
              await Navigator.pushNamed(context, '/saved-passengers');
              _load();
            },
          ),
          _menuCard(
            Icons.location_on_outlined,
            context.l10n.savedAddresses,
            _savedAddresses > 0
                ? context.l10n.savedAddressesCount('$_savedAddresses')
                : context.l10n.manageLocations,
            () async {
              await Navigator.pushNamed(context, '/saved-addresses');
              _load();
            },
          ),
          _menuCard(
            Icons.credit_card_outlined,
            context.l10n.paymentMethods,
            context.l10n.paymentMethodsSub,
            () => Navigator.pushNamed(context, '/payment-methods'),
          ),
        ]),
        _group(context.l10n.moreSection, [
          _menuCard(
            Icons.settings_outlined,
            context.l10n.appSettings,
            context.l10n.appSettingsSub,
            () => Navigator.pushNamed(context, '/settings'),
          ),
          _menuCard(
            Icons.verified_user_outlined,
            context.l10n.helpSupport,
            context.l10n.helpSupportSub,
            () => Navigator.pushNamed(context, '/help'),
          ),
          _menuCard(
            Icons.description_outlined,
            context.l10n.termsPolicies,
            context.l10n.termsPoliciesSub,
            () => Navigator.pushNamed(
              context,
              '/static',
              arguments: 'Terms & Conditions',
            ),
          ),
        ]),
        AppCard(
          padding: EdgeInsets.zero,
          color: AppColors.surface,
          child: MenuTile(
            icon: Icons.logout_rounded,
            iconColor: AppColors.red,
            titleColor: AppColors.red,
            title: context.l10n.logout,
            subtitle: context.l10n.logoutSub,
            onTap: () async {
              final yes = await showDialog<bool>(
                context: context,
                builder: (ctx) => AlertDialog(
                  title: Text(ctx.l10n.logoutConfirmTitle),
                  content: Text(ctx.l10n.logoutConfirmBody),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.pop(ctx, false),
                      child: Text(ctx.l10n.cancel),
                    ),
                    TextButton(
                      onPressed: () => Navigator.pop(ctx, true),
                      style: TextButton.styleFrom(
                        foregroundColor: AppColors.red,
                      ),
                      child: Text(ctx.l10n.yesLogout),
                    ),
                  ],
                ),
              );
              if (yes != true) return;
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

  Widget _menuCard(
    IconData icon,
    String title,
    String sub,
    VoidCallback onTap,
  ) {
    return MenuTile(
      icon: icon,
      iconColor: AppColors.primary,
      title: title,
      subtitle: sub,
      onTap: onTap,
    );
  }

  /// A titled card holding several menu rows with thin lines between them.
  Widget _group(String title, List<Widget> tiles) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(4, 4, 4, 8),
          child: Text(
            title,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w800,
              color: AppColors.textGrey,
              letterSpacing: 0.3,
            ),
          ),
        ),
        AppCard(
          padding: EdgeInsets.zero,
          margin: const EdgeInsets.only(bottom: 12),
          child: Column(
            children: [
              for (var i = 0; i < tiles.length; i++) ...[
                if (i > 0)
                  Divider(height: 1, indent: 64, color: AppColors.border),
                tiles[i],
              ],
            ],
          ),
        ),
      ],
    );
  }
}
