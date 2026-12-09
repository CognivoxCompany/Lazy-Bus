import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/auth/session.dart';
import '../../../../core/network/api_client.dart';
import 'otp_screen.dart';
import '../../../../shared/widgets/brand_logo.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  bool _isRegister = false;
  final _phoneCtrl = TextEditingController(text: '98765 43210');
  final _emailCtrl = TextEditingController();
  final _firstCtrl = TextEditingController();
  final _lastCtrl = TextEditingController();
  final _regPhoneCtrl = TextEditingController();
  bool _busy = false;

  static final _emailRe = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$');

  void _toast(String msg) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(msg)));
  }

  /// Mobile OTP: Firebase sends the SMS, then the OTP screen opens.
  Future<void> _sendPhoneOtp(String raw) async {
    var phone = raw.replaceAll(RegExp(r'\D'), '');
    if (phone.length == 12 && phone.startsWith('91')) phone = phone.substring(2);
    if (!RegExp(r'^[6-9]\d{9}$').hasMatch(phone)) {
      _toast(context.l10n.errInvalidMobile);
      return;
    }
    if (_busy) return;
    setState(() => _busy = true);
    _toast(context.l10n.sendingOtpTo(phone));
    try {
      final sms = await Session.instance.sendPhoneOtp(phone);
      if (!mounted) return;
      ScaffoldMessenger.of(context).hideCurrentSnackBar();
      Navigator.pushNamed(context, '/otp',
          arguments: OtpArgs(phone: phone, sms: sms));
    } on ApiException catch (e) {
      _toast(e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _google() async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      final ok = await Session.instance.signInWithGoogle();
      if (ok && mounted) {
        Navigator.pushNamedAndRemoveUntil(context, '/home', (_) => false);
      }
    } on ApiException catch (e) {
      _toast(e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  /// Sends the email OTP and opens the OTP screen. `register` = Register tab fields.
  Future<bool> _sendEmailOtp(String email, {Map<String, String>? register}) async {
    if (!_emailRe.hasMatch(email)) {
      _toast(context.l10n.errInvalidEmail);
      return false;
    }
    if (_busy) return false;
    setState(() => _busy = true);
    try {
      final wait = await Session.instance.sendEmailOtp(email);
      if (!mounted) return true;
      Navigator.pushNamed(context, '/otp',
          arguments: OtpArgs(email: email, resendAfter: wait, register: register));
      return true;
    } on ApiException catch (e) {
      _toast(e.message);
      return false;
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  void dispose() {
    _phoneCtrl.dispose();
    _emailCtrl.dispose();
    _firstCtrl.dispose();
    _lastCtrl.dispose();
    _regPhoneCtrl.dispose();
    super.dispose();
  }

  void _openMobileSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(22))),
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(
            20, 20, 20, 20 + MediaQuery.of(ctx).viewInsets.bottom),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(context.l10n.enterMobileNumber,
                style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
            const SizedBox(height: 6),
            Text(context.l10n.otpWillBeSent,
                style: TextStyle(color: AppColors.textGrey, fontSize: 13.5)),
            const SizedBox(height: 14),
            TextField(
              controller: _phoneCtrl,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(
                prefixText: '+91  ',
                hintText: '98765 43210',
              ),
            ),
            const SizedBox(height: 16),
            GradientButton.blue(
              label: context.l10n.sendOtp,
              trailingIcon: Icons.arrow_forward,
              onTap: () {
                Navigator.pop(ctx);
                _sendPhoneOtp(_phoneCtrl.text);
              },
            ),
          ],
        ),
      ),
    );
  }

  void _openEmailSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(22))),
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(
            20, 20, 20, 20 + MediaQuery.of(ctx).viewInsets.bottom),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(context.l10n.loginWithEmail,
                style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
            const SizedBox(height: 14),
            TextField(
              controller: _emailCtrl,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(hintText: 'you@example.com'),
            ),
            const SizedBox(height: 16),
            GradientButton.blue(
              label: context.l10n.sendEmailOtp,
              trailingIcon: Icons.arrow_forward,
              onTap: () async {
                final mail = _emailCtrl.text.trim().toLowerCase();
                if (!_emailRe.hasMatch(mail)) {
                  _toast(context.l10n.errInvalidEmail);
                  return;
                }
                Navigator.pop(ctx);
                await _sendEmailOtp(mail);
              },
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.of(context).padding.top;
    return Scaffold(
      backgroundColor: Colors.white,
      body: SingleChildScrollView(
        child: Column(
          children: [
            // Top Bus Header
            Container(
              height: 195 + top,
              width: double.infinity,
              decoration:
                  const BoxDecoration(gradient: AppColors.headerGradient),
              child: Stack(
                children: [
                  const Positioned.fill(child: HeaderArt()),
                  Padding(
                    padding: EdgeInsets.fromLTRB(16, top + 12, 16, 16),
                    child: Stack(
                      children: [
                        Align(
                          alignment: Alignment.topRight,
                          child: Container(
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.9),
                              shape: BoxShape.circle,
                            ),
                            child: BellIcon(
                              color: AppColors.primaryDark,
                              onTap: () => Navigator.pushNamed(
                                  context, '/notifications'),
                            ),
                          ),
                        ),
                        const Align(
                          alignment: Alignment.topCenter,
                          child: Padding(
                            padding: EdgeInsets.only(top: 4),
                            child: BrandLogo(size: 30, showTagline: true),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Transform.translate(
              offset: const Offset(0, -24),
              child: Container(
                width: double.infinity,
                decoration: const BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
                ),
                padding: const EdgeInsets.fromLTRB(18, 18, 18, 12),
                child: Column(
                  children: [
                    // Login / Register toggle pill
                    Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        color: AppColors.tint,
                        borderRadius: BorderRadius.circular(30),
                      ),
                      child: Row(
                        children: [
                          _modeTab(context.l10n.login, Icons.person, !_isRegister,
                              () => setState(() => _isRegister = false)),
                          _modeTab(context.l10n.register, Icons.person_add, _isRegister,
                              () => setState(() => _isRegister = true)),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),
                    if (!_isRegister) ...[
                      Text(context.l10n.welcomeBack,
                          style: TextStyle(
                              fontSize: 24, fontWeight: FontWeight.w900)),
                      const SizedBox(height: 4),
                      Text(context.l10n.loginSubtitle,
                          style: TextStyle(
                              color: AppColors.textGrey, fontSize: 15)),
                      const SizedBox(height: 18),
                      _methodCard(
                        icon: Icons.phone_android_rounded,
                        iconColor: AppColors.primary,
                        title: context.l10n.loginWithMobile,
                        sub: context.l10n.otpOnPhone,
                        onTap: _openMobileSheet,
                      ),
                      _methodCard(
                        icon: Icons.email_rounded,
                        iconColor: AppColors.primary,
                        title: context.l10n.loginWithEmail,
                        sub: context.l10n.otpOnEmail,
                        onTap: _openEmailSheet,
                      ),
                      _methodCard(
                        icon: Icons.g_mobiledata_rounded,
                        iconColor: AppColors.red,
                        title: context.l10n.continueWithGoogle,
                        sub: context.l10n.quickSecureLogin,
                        onTap: _google,
                      ),
                    ] else ...[
                      Text(context.l10n.createAccount,
                          style: TextStyle(
                              fontSize: 23, fontWeight: FontWeight.w900)),
                      const SizedBox(height: 4),
                      Text(context.l10n.registerSubtitle,
                          style: TextStyle(
                              color: AppColors.textGrey, fontSize: 14)),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: _firstCtrl,
                              decoration: InputDecoration(
                                  hintText: context.l10n.firstName),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: TextField(
                              controller: _lastCtrl,
                              decoration:
                                  InputDecoration(hintText: context.l10n.lastName),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        controller: _emailCtrl,
                        keyboardType: TextInputType.emailAddress,
                        decoration: InputDecoration(
                            hintText: context.l10n.emailAddress),
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        controller: _regPhoneCtrl,
                        keyboardType: TextInputType.phone,
                        decoration: InputDecoration(
                            prefixText: '+91  ',
                            hintText: context.l10n.phoneNumber),
                      ),
                      const SizedBox(height: 16),
                      GradientButton.blue(
                        label: _busy ? context.l10n.sendingOtp : context.l10n.registerVerifyOtp,
                        trailingIcon: Icons.arrow_forward,
                        onTap: () {
                          if (_firstCtrl.text.trim().isEmpty) {
                            _toast(context.l10n.enterFirstName);
                            return;
                          }
                          final phone = _regPhoneCtrl.text.replaceAll(RegExp(r'\D'), '');
                          if (phone.isNotEmpty && phone.length != 10) {
                            _toast(context.l10n.enterTenDigitMobile);
                            return;
                          }
                          _sendEmailOtp(_emailCtrl.text.trim().toLowerCase(), register: {
                            'firstName': _firstCtrl.text,
                            'lastName': _lastCtrl.text,
                            if (phone.isNotEmpty) 'phone': '+91$phone',
                          });
                        },
                      ),
                    ],
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(child: Divider()),
                        Padding(
                          padding: EdgeInsets.symmetric(horizontal: 12),
                          child: Text(context.l10n.or,
                              style: TextStyle(
                                  color: AppColors.textGrey,
                                  fontWeight: FontWeight.w700)),
                        ),
                        Expanded(child: Divider()),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 16, vertical: 12),
                      decoration: BoxDecoration(
                        color: AppColors.tint.withValues(alpha: 0.7),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.verified_user,
                              color: AppColors.green, size: 28),
                          SizedBox(width: 12),
                          Flexible(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(context.l10n.dataSafe,
                                    style: TextStyle(
                                        fontWeight: FontWeight.w800,
                                        fontSize: 14)),
                                Text(context.l10n.neverShare,
                                    style: TextStyle(
                                        fontSize: 12.5,
                                        color: AppColors.textGrey)),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    Wrap(
                      alignment: WrapAlignment.center,
                      children: [
                        Text(context.l10n.agreePrefix,
                            style: TextStyle(
                                fontSize: 12.5, color: AppColors.textGrey)),
                        GestureDetector(
                          onTap: () => Navigator.pushNamed(context, '/static',
                              arguments: 'Terms & Conditions'),
                          child: Text(context.l10n.termsConditions,
                              style: const TextStyle(
                                  fontSize: 12.5,
                                  color: AppColors.primary,
                                  decoration: TextDecoration.underline)),
                        ),
                        Text(context.l10n.and,
                            style: TextStyle(
                                fontSize: 12.5, color: AppColors.textGrey)),
                        GestureDetector(
                          onTap: () => Navigator.pushNamed(context, '/static',
                              arguments: 'Privacy Policy'),
                          child: Text(context.l10n.privacyPolicy,
                              style: const TextStyle(
                                  fontSize: 12.5,
                                  color: AppColors.primary,
                                  decoration: TextDecoration.underline)),
                        ),
                        if (context.l10n.agreeSuffix.isNotEmpty)
                          Text(context.l10n.agreeSuffix,
                              style: const TextStyle(
                                  fontSize: 12.5, color: AppColors.textGrey)),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _modeTab(
      String label, IconData icon, bool active, VoidCallback onTap) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 11),
          decoration: BoxDecoration(
            color: active ? AppColors.primary : Colors.transparent,
            borderRadius: BorderRadius.circular(26),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon,
                  size: 19,
                  color: active ? Colors.white : AppColors.primaryDark),
              const SizedBox(width: 6),
              Text(label,
                  style: TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 15,
                      color: active ? Colors.white : AppColors.primaryDark)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _methodCard({
    required IconData icon,
    required Color iconColor,
    required String title,
    required String sub,
    required VoidCallback onTap,
  }) {
    return AppCard(
      onTap: onTap,
      color: AppColors.tint.withValues(alpha: 0.55),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
      margin: const EdgeInsets.only(bottom: 11),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: iconColor, size: 28),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title,
                    style: const TextStyle(
                        fontSize: 15.5, fontWeight: FontWeight.w800)),
                Text(sub,
                    style: const TextStyle(
                        fontSize: 12.5, color: AppColors.textGrey)),
              ],
            ),
          ),
          const Icon(Icons.chevron_right, color: AppColors.textDark),
        ],
      ),
    );
  }
}
