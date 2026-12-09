import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/auth/session.dart';
import '../../../../core/auth/login_gate.dart';
import '../../../../shared/widgets/animated_header_bus.dart';
import '../../../../core/network/api_client.dart';
import 'otp_screen.dart';
import '../../../../shared/widgets/brand_logo.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, this.prompt});

  /// Set when a step inside the app (e.g. booking) asked for login.
  final LoginPrompt? prompt;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  bool _isRegister = false;
  final _phoneCtrl = TextEditingController();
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
    if (phone.length == 12 && phone.startsWith('91')) {
      phone = phone.substring(2);
    }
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
      Navigator.pushNamed(
        context,
        '/otp',
        arguments: OtpArgs(phone: phone, sms: sms),
      );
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
      if (ok && mounted) LoginGate.done(context);
    } on ApiException catch (e) {
      _toast(e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  /// Sends the email OTP and opens the OTP screen. `register` = Register tab fields.
  Future<bool> _sendEmailOtp(
    String email, {
    Map<String, String>? register,
  }) async {
    if (!_emailRe.hasMatch(email)) {
      _toast(context.l10n.errInvalidEmail);
      return false;
    }
    if (_busy) return false;
    setState(() => _busy = true);
    try {
      final wait = await Session.instance.sendEmailOtp(email);
      if (!mounted) return true;
      Navigator.pushNamed(
        context,
        '/otp',
        arguments: OtpArgs(email: email, resendAfter: wait, register: register),
      );
      return true;
    } on ApiException catch (e) {
      _toast(e.message);
      return false;
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Route<dynamic>? _myRoute;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (widget.prompt != null && _myRoute == null) {
      _myRoute = ModalRoute.of(context);
      LoginGate.route = _myRoute;
    }
  }

  /// Skip: a guest goes on to Home; from inside the app, just go back.
  Future<void> _skip() async {
    if (widget.prompt != null) {
      Navigator.pop(context, false);
      return;
    }
    await LoginGate.setSkipped(true);
    if (!mounted) return;
    Navigator.pushNamedAndRemoveUntil(context, '/home', (_) => false);
  }

  @override
  void dispose() {
    if (LoginGate.route == _myRoute) LoginGate.route = null;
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
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          20,
          20,
          20 + MediaQuery.of(ctx).viewInsets.bottom,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              context.l10n.enterMobileNumber,
              style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 6),
            Text(
              context.l10n.otpWillBeSent,
              style: TextStyle(color: AppColors.textGrey, fontSize: 13.5),
            ),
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
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          20,
          20,
          20 + MediaQuery.of(ctx).viewInsets.bottom,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              context.l10n.loginWithEmail,
              style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
            ),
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
      backgroundColor: AppColors.surface,
      body: SingleChildScrollView(
        child: Column(
          children: [
            // Top header: logo, Skip, and a bus that drives across.
            Container(
              height: 210 + top,
              width: double.infinity,
              decoration: const BoxDecoration(
                gradient: AppColors.headerGradient,
              ),
              child: Stack(
                children: [
                  const Positioned.fill(child: HeaderArt(showBus: false)),
                  Padding(
                    padding: EdgeInsets.fromLTRB(8, top + 6, 8, 0),
                    child: Row(
                      children: [
                        if (widget.prompt != null || Navigator.canPop(context))
                          IconButton(
                            onPressed: () => Navigator.maybePop(context, false),
                            icon: const Icon(
                              Icons.arrow_back,
                              color: Colors.white,
                            ),
                          )
                        else
                          const SizedBox(width: 48),
                        const Spacer(),
                        TextButton(
                          onPressed: _skip,
                          style: TextButton.styleFrom(
                            foregroundColor: Colors.white,
                            backgroundColor: Colors.white.withValues(
                              alpha: 0.16,
                            ),
                            shape: const StadiumBorder(),
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                context.l10n.skip,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              const SizedBox(width: 2),
                              const Icon(Icons.chevron_right, size: 18),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  Positioned(
                    top: top + 54,
                    left: 0,
                    right: 0,
                    child: const Center(
                      child: BrandLogo(size: 30, showTagline: true),
                    ),
                  ),
                  const Positioned(
                    left: 0,
                    right: 0,
                    bottom: 34,
                    // Drives in, stops in the middle ~2.5 s, drives on — on a loop.
                    child: AnimatedHeaderBus(
                      size: 52,
                      pause: Duration(milliseconds: 2500),
                    ),
                  ),
                ],
              ),
            ),
            Transform.translate(
              offset: const Offset(0, -24),
              child: Container(
                width: double.infinity,
                decoration: BoxDecoration(
                  color: AppColors.surface,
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
                          _modeTab(
                            context.l10n.login,
                            Icons.person,
                            !_isRegister,
                            () => setState(() => _isRegister = false),
                          ),
                          _modeTab(
                            context.l10n.register,
                            Icons.person_add,
                            _isRegister,
                            () => setState(() => _isRegister = true),
                          ),
                        ],
                      ),
                    ),
                    if (widget.prompt != null) ...[
                      const SizedBox(height: 14),
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 12,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.orangeLight,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: AppColors.orange.withValues(alpha: 0.35),
                          ),
                        ),
                        child: Row(
                          children: [
                            const Icon(
                              Icons.lock_outline_rounded,
                              color: AppColors.orange,
                              size: 22,
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                widget.prompt!.message,
                                style: const TextStyle(
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                    const SizedBox(height: 20),
                    if (!_isRegister) ...[
                      Text(
                        context.l10n.welcomeBack,
                        style: TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        context.l10n.loginSubtitle,
                        style: TextStyle(
                          color: AppColors.textGrey,
                          fontSize: 15,
                        ),
                      ),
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
                        icon: null,
                        iconColor: AppColors.red,
                        title: context.l10n.continueWithGoogle,
                        sub: context.l10n.quickSecureLogin,
                        onTap: _google,
                      ),
                    ] else ...[
                      Text(
                        context.l10n.createAccount,
                        style: TextStyle(
                          fontSize: 23,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        context.l10n.registerSubtitle,
                        style: TextStyle(
                          color: AppColors.textGrey,
                          fontSize: 14,
                        ),
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: _firstCtrl,
                              decoration: InputDecoration(
                                hintText: context.l10n.firstName,
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: TextField(
                              controller: _lastCtrl,
                              decoration: InputDecoration(
                                hintText: context.l10n.lastName,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        controller: _emailCtrl,
                        keyboardType: TextInputType.emailAddress,
                        decoration: InputDecoration(
                          hintText: context.l10n.emailAddress,
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        controller: _regPhoneCtrl,
                        keyboardType: TextInputType.phone,
                        decoration: InputDecoration(
                          prefixText: '+91  ',
                          hintText: context.l10n.phoneNumber,
                        ),
                      ),
                      const SizedBox(height: 16),
                      GradientButton.blue(
                        label: _busy
                            ? context.l10n.sendingOtp
                            : context.l10n.registerVerifyOtp,
                        trailingIcon: Icons.arrow_forward,
                        onTap: () {
                          if (_firstCtrl.text.trim().isEmpty) {
                            _toast(context.l10n.enterFirstName);
                            return;
                          }
                          final phone = _regPhoneCtrl.text.replaceAll(
                            RegExp(r'\D'),
                            '',
                          );
                          if (phone.isNotEmpty && phone.length != 10) {
                            _toast(context.l10n.enterTenDigitMobile);
                            return;
                          }
                          _sendEmailOtp(
                            _emailCtrl.text.trim().toLowerCase(),
                            register: {
                              'firstName': _firstCtrl.text,
                              'lastName': _lastCtrl.text,
                              if (phone.isNotEmpty) 'phone': '+91$phone',
                            },
                          );
                        },
                      ),
                    ],
                    const SizedBox(height: 6),
                    if (widget.prompt == null)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: Text(
                          context.l10n.loginSkipHint,
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 12.5,
                            color: AppColors.textGrey,
                          ),
                        ),
                      ),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          Icons.verified_user_rounded,
                          color: AppColors.green,
                          size: 18,
                        ),
                        const SizedBox(width: 6),
                        Flexible(
                          child: Text(
                            '${context.l10n.dataSafe} • ${context.l10n.neverShare}',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 12,
                              color: AppColors.textGrey,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Wrap(
                      alignment: WrapAlignment.center,
                      children: [
                        Text(
                          context.l10n.agreePrefix,
                          style: TextStyle(
                            fontSize: 12.5,
                            color: AppColors.textGrey,
                          ),
                        ),
                        GestureDetector(
                          onTap: () => Navigator.pushNamed(
                            context,
                            '/static',
                            arguments: 'Terms & Conditions',
                          ),
                          child: Text(
                            context.l10n.termsConditions,
                            style: const TextStyle(
                              fontSize: 12.5,
                              color: AppColors.primary,
                              decoration: TextDecoration.underline,
                            ),
                          ),
                        ),
                        Text(
                          context.l10n.and,
                          style: TextStyle(
                            fontSize: 12.5,
                            color: AppColors.textGrey,
                          ),
                        ),
                        GestureDetector(
                          onTap: () => Navigator.pushNamed(
                            context,
                            '/static',
                            arguments: 'Privacy Policy',
                          ),
                          child: Text(
                            context.l10n.privacyPolicy,
                            style: const TextStyle(
                              fontSize: 12.5,
                              color: AppColors.primary,
                              decoration: TextDecoration.underline,
                            ),
                          ),
                        ),
                        if (context.l10n.agreeSuffix.isNotEmpty)
                          Text(
                            context.l10n.agreeSuffix,
                            style: TextStyle(
                              fontSize: 12.5,
                              color: AppColors.textGrey,
                            ),
                          ),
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
    String label,
    IconData icon,
    bool active,
    VoidCallback onTap,
  ) {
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
              Icon(
                icon,
                size: 19,
                color: active ? Colors.white : AppColors.primaryDark,
              ),
              const SizedBox(width: 6),
              Text(
                label,
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 15,
                  color: active ? Colors.white : AppColors.primaryDark,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _methodCard({
    required IconData? icon,
    required Color iconColor,
    required String title,
    required String sub,
    required VoidCallback onTap,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 11),
      child: Material(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          onTap: _busy ? null : onTap,
          borderRadius: BorderRadius.circular(16),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppColors.border),
            ),
            child: Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: iconColor.withValues(alpha: 0.10),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: icon != null
                      ? Icon(icon, color: iconColor, size: 24)
                      : const Text(
                          'G',
                          style: TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w900,
                            color: Color(0xFF4285F4),
                          ),
                        ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: const TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        sub,
                        style: TextStyle(
                          fontSize: 12.5,
                          color: AppColors.textGrey,
                        ),
                      ),
                    ],
                  ),
                ),
                Icon(
                  Icons.arrow_forward_ios_rounded,
                  size: 15,
                  color: AppColors.textGrey,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
