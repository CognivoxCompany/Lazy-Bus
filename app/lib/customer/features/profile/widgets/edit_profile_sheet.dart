import 'package:flutter/material.dart';

import '../../../../core/auth/session.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../l10n/l10n.dart';

/// Personal Information: name, mobile for bookings, gender, date of birth.
/// Returns true when saved.
Future<bool?> showEditProfileSheet(BuildContext context) =>
    showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => const _EditProfileSheet(),
    );

class _EditProfileSheet extends StatefulWidget {
  const _EditProfileSheet();

  @override
  State<_EditProfileSheet> createState() => _EditProfileSheetState();
}

class _EditProfileSheetState extends State<_EditProfileSheet> {
  final _u = Session.instance.user ?? const <String, dynamic>{};
  late final _first = TextEditingController(text: '${_u['firstName'] ?? ''}');
  late final _last = TextEditingController(text: '${_u['lastName'] ?? ''}');
  late final _mobile = TextEditingController(
    text: _tenDigits('${_u['contactPhone'] ?? _u['phone'] ?? ''}'),
  );
  late String _gender = '${_u['gender'] ?? ''}';
  late String _dob = '${_u['dateOfBirth'] ?? ''}'.length >= 10
      ? '${_u['dateOfBirth']}'.substring(0, 10)
      : '';
  bool _saving = false;
  String? _error;

  static String _tenDigits(String phone) {
    final d = phone.replaceAll(RegExp(r'\D'), '');
    return d.length > 10 ? d.substring(d.length - 10) : d;
  }

  @override
  void dispose() {
    _first.dispose();
    _last.dispose();
    _mobile.dispose();
    super.dispose();
  }

  Future<void> _pickDob() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: DateTime.tryParse(_dob) ?? DateTime(now.year - 25),
      firstDate: DateTime(1900),
      lastDate: now,
    );
    if (picked != null) setState(() => _dob = apiDate(picked));
  }

  Future<void> _save() async {
    final first = _first.text.trim();
    final mobile = _tenDigits(_mobile.text);
    if (first.length < 2) {
      setState(() => _error = context.l10n.enterYourFirstName);
      return;
    }
    if (mobile.isNotEmpty && mobile.length != 10) {
      setState(() => _error = context.l10n.errValidMobile);
      return;
    }
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await Session.instance.updateProfile({
        'firstName': first,
        'lastName': _last.text.trim(),
        'contactPhone': mobile,
        'gender': _gender,
        'dateOfBirth': _dob,
      });
      if (mounted) Navigator.pop(context, true);
    } catch (e) {
      if (mounted) {
        setState(() {
          _saving = false;
          _error = '$e';
        });
      }
    }
  }

  Widget _label(String t) => Padding(
    padding: const EdgeInsets.only(top: 12, bottom: 4),
    child: Text(t, style: const TextStyle(fontSize: 12)),
  );

  Widget _genderBtn(String value, String label, IconData icon) {
    final active = _gender == value;
    return Expanded(
      child: InkWell(
        onTap: () => setState(() => _gender = value),
        borderRadius: BorderRadius.circular(10),
        child: Container(
          margin: const EdgeInsets.only(right: 8),
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: active ? AppColors.tint : Colors.white,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: active ? AppColors.primary : AppColors.border,
              width: active ? 1.5 : 1,
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 18,
                color: active ? AppColors.primary : AppColors.textGrey,
              ),
              const SizedBox(width: 4),
              Text(
                label,
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                  color: active ? AppColors.primary : AppColors.textDark,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final email = '${_u['email'] ?? ''}';
    return Padding(
      padding: EdgeInsets.fromLTRB(
        16,
        16,
        16,
        16 + MediaQuery.of(context).viewInsets.bottom,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              context.l10n.personalInformation,
              style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
            ),
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _label(context.l10n.firstNameReq),
                      TextField(
                        controller: _first,
                        textCapitalization: TextCapitalization.words,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _label(context.l10n.lastName),
                      TextField(
                        controller: _last,
                        textCapitalization: TextCapitalization.words,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            _label(context.l10n.mobileForBookings),
            TextField(
              controller: _mobile,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(prefixText: '🇮🇳 +91  '),
            ),
            if (email.isNotEmpty) ...[
              _label(context.l10n.email),
              InputDecorator(
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.email_outlined, size: 19),
                ),
                child: Text(
                  email,
                  style: const TextStyle(color: AppColors.textGrey),
                ),
              ),
            ],
            _label(context.l10n.gender),
            Row(
              children: [
                _genderBtn('male', context.l10n.genderMale, Icons.male),
                _genderBtn('female', context.l10n.genderFemale, Icons.female),
                _genderBtn('other', context.l10n.genderOther, Icons.person_outline),
              ],
            ),
            _label(context.l10n.dateOfBirth),
            InkWell(
              onTap: _pickDob,
              borderRadius: BorderRadius.circular(10),
              child: InputDecorator(
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.cake_outlined, size: 19),
                ),
                child: Text(_dob.isEmpty ? context.l10n.selectDate : prettyDate(_dob)),
              ),
            ),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Text(
                  _error!,
                  style: const TextStyle(
                    color: AppColors.red,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            const SizedBox(height: 16),
            GradientButton(
              label: _saving ? context.l10n.saving : context.l10n.saveChanges,
              icon: Icons.check,
              height: 48,
              onTap: _saving ? () {} : _save,
            ),
          ],
        ),
      ),
    );
  }
}
