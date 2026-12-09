import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../../../core/auth/session.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../widgets/edit_profile_sheet.dart';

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
    if (saved == true && mounted) _toast('Profile updated');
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
              title: const Text('Take Photo'),
              onTap: () => Navigator.pop(ctx, 'camera'),
            ),
            ListTile(
              leading: const Icon(Icons.photo_library_outlined),
              title: const Text('Choose from Gallery'),
              onTap: () => Navigator.pop(ctx, 'gallery'),
            ),
            if (hasPhoto)
              ListTile(
                leading: const Icon(Icons.delete_outline, color: AppColors.red),
                title: const Text(
                  'Remove Photo',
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
        _toast('Profile photo removed');
      } else {
        final file = await ImagePicker().pickImage(
          source: choice == 'camera' ? ImageSource.camera : ImageSource.gallery,
          maxWidth: 800,
          maxHeight: 800,
          imageQuality: 85,
        );
        if (file == null) return;
        await _session.uploadPhoto(file.path);
        _toast('Profile photo updated');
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
                      CircleAvatar(
                        radius: 34,
                        backgroundColor: AppColors.tint,
                        foregroundImage: photo.isEmpty
                            ? null
                            : NetworkImage(photo),
                        child: _uploading
                            ? const CircularProgressIndicator(strokeWidth: 2)
                            : const Icon(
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
                              ? 'Mobile number not added'
                              : _session.phone,
                          style: const TextStyle(fontSize: 13),
                        ),
                        Text(
                          _session.email,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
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
                      label: 'Edit Profile',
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
                    label: 'Total Bookings',
                    color: AppColors.primary,
                    bg: AppColors.tint,
                  ),
                  StatBox(
                    icon: Icons.check_circle,
                    value: _stat('completed'),
                    label: 'Completed',
                    color: AppColors.green,
                    bg: AppColors.greenLight,
                  ),
                  StatBox(
                    icon: Icons.calendar_today,
                    value: _stat('upcoming'),
                    label: 'Upcoming',
                    color: AppColors.primary,
                    bg: const Color(0xFFEDF2FD),
                  ),
                  StatBox(
                    icon: Icons.cancel_outlined,
                    value: _stat('cancelled'),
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
          _editProfile,
        ),
        _menuCard(
          Icons.groups_outlined,
          'Saved Passengers',
          _savedPassengers > 0
              ? '$_savedPassengers saved travellers'
              : 'Manage frequent travellers',
          () async {
            await Navigator.pushNamed(context, '/saved-passengers');
            _load();
          },
        ),
        _menuCard(
          Icons.location_on_outlined,
          'Saved Addresses',
          _savedAddresses > 0
              ? '$_savedAddresses saved addresses'
              : 'Manage your boarding & dropping locations',
          () async {
            await Navigator.pushNamed(context, '/saved-addresses');
            _load();
          },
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
          () => Navigator.pushNamed(
            context,
            '/static',
            arguments: 'Terms & Conditions',
          ),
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
