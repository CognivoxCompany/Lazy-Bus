import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../../core/auth/login_gate.dart';
import '../../../../core/auth/session.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../l10n/l10n.dart';
import '../../../../shared/widgets/brand_logo.dart';
import '../../../../shared/widgets/buttons.dart';

/// Right after the first login: first name, last name and mobile number.
/// One login page does both login and sign-up, so this is the "register" part.
class CompleteProfileScreen extends StatefulWidget {
  const CompleteProfileScreen({super.key});

  @override
  State<CompleteProfileScreen> createState() => _CompleteProfileScreenState();
}

class _CompleteProfileScreenState extends State<CompleteProfileScreen> {
  final _first = TextEditingController();
  final _last = TextEditingController();
  final _mobile = TextEditingController();
  bool _busy = false;

  Session get _s => Session.instance;

  @override
  void initState() {
    super.initState();
    final u = _s.user ?? const {};
    _first.text = ((u['firstName'] as String?) ?? '').trim();
    _last.text = ((u['lastName'] as String?) ?? '').trim();
    _mobile.text = _tenDigits(_s.phone);
  }

  static String _tenDigits(String raw) {
    var d = raw.replaceAll(RegExp(r'\D'), '');
    if (d.length == 12 && d.startsWith('91')) d = d.substring(2);
    return d;
  }

  void _toast(String msg) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(msg)));
  }

  Future<void> _save() async {
    final first = _first.text.trim();
    final mobile = _tenDigits(_mobile.text);
    if (first.isEmpty) return _toast(context.l10n.enterFirstName);
    if (!_s.hasVerifiedPhone && !RegExp(r'^[6-9]\d{9}$').hasMatch(mobile)) {
      return _toast(context.l10n.enterTenDigitMobile);
    }
    if (_busy) return;
    FocusScope.of(context).unfocus();
    setState(() => _busy = true);
    try {
      await _s.updateProfile({
        'firstName': first,
        'lastName': _last.text.trim(),
        // A verified (OTP) number is already on the account.
        if (!_s.hasVerifiedPhone) 'contactPhone': '+91$mobile',
      });
      if (!mounted) return;
      LoginGate.finish(context);
    } on ApiException catch (e) {
      _toast(e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  /// Wrong account: log out and go back to the login page.
  Future<void> _otherAccount() async {
    await _s.logout();
    if (!mounted) return;
    final nav = Navigator.of(context);
    var hasLogin = false;
    nav.popUntil((r) {
      if (r.settings.name == '/login') hasLogin = true;
      return hasLogin || r.isFirst;
    });
    if (!hasLogin) nav.pushReplacementNamed('/login');
  }

  @override
  void dispose() {
    _first.dispose();
    _last.dispose();
    _mobile.dispose();
    super.dispose();
  }

  InputDecoration _field(String label, IconData icon) => InputDecoration(
    labelText: label,
    prefixIcon: Icon(icon, color: AppColors.primary, size: 21),
  );

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.of(context).padding.top;
    final verified = _s.hasVerifiedPhone;
    final l = context.l10n;
    return PopScope(
      canPop: false,
      child: Scaffold(
        backgroundColor: AppColors.surface,
        body: SingleChildScrollView(
          child: Column(
            children: [
              Container(
                height: 150 + top,
                width: double.infinity,
                decoration: const BoxDecoration(
                  gradient: AppColors.headerGradient,
                ),
                padding: EdgeInsets.only(top: top),
                child: const Center(child: BrandLogo(size: 28)),
              ),
              Transform.translate(
                offset: const Offset(0, -24),
                child: Container(
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: const BorderRadius.vertical(
                      top: Radius.circular(28),
                    ),
                  ),
                  padding: const EdgeInsets.fromLTRB(20, 26, 20, 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Center(
                        child: Container(
                          width: 64,
                          height: 64,
                          decoration: BoxDecoration(
                            color: AppColors.tint,
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(
                            Icons.person_rounded,
                            color: AppColors.primary,
                            size: 34,
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                      Text(
                        l.completeProfileTitle,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        l.completeProfileSub,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: AppColors.textGrey,
                          fontSize: 14.5,
                        ),
                      ),
                      const SizedBox(height: 22),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: _first,
                              textCapitalization: TextCapitalization.words,
                              textInputAction: TextInputAction.next,
                              decoration: _field(
                                '${l.firstName} *',
                                Icons.badge_outlined,
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: TextField(
                              controller: _last,
                              textCapitalization: TextCapitalization.words,
                              textInputAction: verified
                                  ? TextInputAction.done
                                  : TextInputAction.next,
                              decoration: InputDecoration(
                                labelText: l.lastName,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      TextField(
                        controller: _mobile,
                        readOnly: verified,
                        keyboardType: TextInputType.phone,
                        maxLength: 10,
                        inputFormatters: [
                          FilteringTextInputFormatter.digitsOnly,
                        ],
                        onSubmitted: (_) => _save(),
                        decoration:
                            _field(
                              '${l.mobileNumber} *',
                              Icons.phone_android_rounded,
                            ).copyWith(
                              prefixText: '+91  ',
                              counterText: '',
                              filled: verified,
                              fillColor: AppColors.tint,
                              suffixIcon: verified
                                  ? Padding(
                                      padding: const EdgeInsets.only(right: 12),
                                      child: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Icon(
                                            Icons.verified_rounded,
                                            color: AppColors.green,
                                            size: 18,
                                          ),
                                          const SizedBox(width: 4),
                                          Text(
                                            l.verifiedTag,
                                            style: TextStyle(
                                              color: AppColors.green,
                                              fontWeight: FontWeight.w700,
                                              fontSize: 12.5,
                                            ),
                                          ),
                                        ],
                                      ),
                                    )
                                  : null,
                            ),
                      ),
                      if ((_s.email).isNotEmpty) ...[
                        const SizedBox(height: 10),
                        Row(
                          children: [
                            Icon(
                              Icons.email_outlined,
                              size: 17,
                              color: AppColors.textGrey,
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: Text(
                                _s.email,
                                style: TextStyle(
                                  color: AppColors.textGrey,
                                  fontSize: 13.5,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                      const SizedBox(height: 22),
                      GradientButton.blue(
                        label: _busy ? '...' : l.saveContinue,
                        trailingIcon: Icons.arrow_forward,
                        onTap: _busy ? null : _save,
                      ),
                      const SizedBox(height: 8),
                      TextButton(
                        onPressed: _busy ? null : _otherAccount,
                        child: Text(l.useAnotherAccount),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
