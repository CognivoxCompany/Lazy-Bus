import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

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
  final _phoneCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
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

  /// Sends the email OTP and opens the OTP screen.
  Future<bool> _sendEmailOtp(String email) async {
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
        arguments: OtpArgs(email: email, resendAfter: wait),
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
    super.dispose();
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
              context.l10n.continueWithEmail,
              style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 4),
            Text(
              context.l10n.otpOnEmail,
              style: TextStyle(color: AppColors.textGrey, fontSize: 13.5),
            ),
            const SizedBox(height: 14),
            TextField(
              controller: _emailCtrl,
              keyboardType: TextInputType.emailAddress,
              autofocus: true,
              decoration: const InputDecoration(
                hintText: 'you@example.com',
                prefixIcon: Icon(Icons.email_outlined),
              ),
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
                    if (widget.prompt != null) ...[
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
                    if (widget.prompt != null) const SizedBox(height: 16),
                    Text(
                      context.l10n.loginOrSignUp,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      context.l10n.loginOrSignUpSub,
                      textAlign: TextAlign.center,
                      style: TextStyle(color: AppColors.textGrey, fontSize: 14),
                    ),
                    const SizedBox(height: 20),
                    _phoneBox(),
                    const SizedBox(height: 12),
                    GradientButton.blue(
                      label: _busy
                          ? context.l10n.sendingOtp
                          : context.l10n.sendOtp,
                      trailingIcon: Icons.arrow_forward,
                      onTap: _busy
                          ? null
                          : () => _sendPhoneOtp(_phoneCtrl.text),
                    ),
                    const SizedBox(height: 18),
                    Row(
                      children: [
                        Expanded(child: Divider(color: AppColors.border)),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          child: Text(
                            context.l10n.or,
                            style: TextStyle(
                              color: AppColors.textGrey,
                              fontWeight: FontWeight.w700,
                              fontSize: 12.5,
                            ),
                          ),
                        ),
                        Expanded(child: Divider(color: AppColors.border)),
                      ],
                    ),
                    const SizedBox(height: 18),
                    _methodCard(
                      icon: Icons.email_rounded,
                      iconColor: AppColors.primary,
                      title: context.l10n.continueWithEmail,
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

  /// +91 and the 10-digit mobile number; "Send OTP" sits under it.
  Widget _phoneBox() {
    return Container(
      height: 58,
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.primary.withValues(alpha: 0.45)),
      ),
      child: Row(
        children: [
          Container(
            margin: const EdgeInsets.all(6),
            padding: const EdgeInsets.symmetric(horizontal: 12),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: AppColors.tint,
              borderRadius: BorderRadius.circular(11),
            ),
            child: const Row(
              children: [
                Text('🇮🇳', style: TextStyle(fontSize: 17)),
                SizedBox(width: 6),
                Text(
                  '+91',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                ),
              ],
            ),
          ),
          Expanded(
            child: TextField(
              controller: _phoneCtrl,
              keyboardType: TextInputType.phone,
              textInputAction: TextInputAction.done,
              maxLength: 10,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              onSubmitted: (v) => _sendPhoneOtp(v),
              style: const TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w700,
                letterSpacing: 1,
              ),
              decoration: InputDecoration(
                counterText: '',
                border: InputBorder.none,
                enabledBorder: InputBorder.none,
                focusedBorder: InputBorder.none,
                filled: false,
                contentPadding: const EdgeInsets.symmetric(horizontal: 8),
              ),
            ),
          ),
        ],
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
