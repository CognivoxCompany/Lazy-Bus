import 'dart:async';

import 'package:flutter/material.dart';

import '../../../../core/auth/login_gate.dart';
import '../../../../core/auth/session.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/brand_logo.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

/// What the login screen passes to the OTP screen.
class OtpArgs {
  final String email;
  final int resendAfter;
  final Map<String, String>? register;

  /// Mobile OTP login: 10-digit number and the SMS Firebase sent.
  final String phone;
  final PhoneOtp? sms;
  const OtpArgs({
    this.email = '',
    this.resendAfter = 60,
    this.register,
    this.phone = '',
    this.sms,
  });
  bool get isPhone => sms != null;
}

class OtpScreen extends StatefulWidget {
  final OtpArgs args;
  const OtpScreen({super.key, required this.args});

  @override
  State<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends State<OtpScreen> {
  final _ctrls = List.generate(6, (_) => TextEditingController());
  final _nodes = List.generate(6, (_) => FocusNode());
  int _seconds = 0;
  Timer? _timer;
  bool _busy = false;
  PhoneOtp? _sms;

  String get _target =>
      widget.args.isPhone ? '+91 ${widget.args.phone}' : widget.args.email;

  @override
  void initState() {
    super.initState();
    _sms = widget.args.sms;
    _startTimer(widget.args.resendAfter);
    WidgetsBinding.instance.addPostFrameCallback(
      (_) => _nodes[0].requestFocus(),
    );
    Session.instance.autoPhoneCredential.addListener(_onAutoSms);
  }

  /// Android read the SMS itself: log in without typing.
  Future<void> _onAutoSms() async {
    final credential = Session.instance.autoPhoneCredential.value;
    if (credential == null || _busy || !widget.args.isPhone) return;
    final code = credential.smsCode ?? '';
    for (var k = 0; k < 6; k++) {
      _ctrls[k].text = k < code.length ? code[k] : '';
    }
    setState(() => _busy = true);
    try {
      await Session.instance.loginWithPhoneCredential(
        credential,
        phone: widget.args.phone,
      );
      if (!mounted) return;
      LoginGate.done(context);
    } catch (e) {
      _toast(_message(e));
      if (mounted) setState(() => _busy = false);
    }
  }

  void _startTimer(int seconds) {
    _timer?.cancel();
    setState(() => _seconds = seconds);
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return t.cancel();
      if (_seconds <= 1) {
        t.cancel();
        setState(() => _seconds = 0);
      } else {
        setState(() => _seconds--);
      }
    });
  }

  @override
  void dispose() {
    Session.instance.autoPhoneCredential.removeListener(_onAutoSms);
    _timer?.cancel();
    for (final c in _ctrls) {
      c.dispose();
    }
    for (final n in _nodes) {
      n.dispose();
    }
    super.dispose();
  }

  void _toast(String msg) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(msg)));
  }

  String _message(Object e) =>
      e is ApiException ? e.message : context.l10n.errReachLazyBus;

  Future<void> _resend() async {
    if (_busy || _seconds > 0) return;
    setState(() => _busy = true);
    try {
      var wait = 60;
      if (widget.args.isPhone) {
        _sms = await Session.instance.sendPhoneOtp(
          widget.args.phone,
          resendToken: _sms?.resendToken,
        );
      } else {
        wait = await Session.instance.sendEmailOtp(widget.args.email);
      }
      for (final c in _ctrls) {
        c.clear();
      }
      _nodes[0].requestFocus();
      _startTimer(wait);
      _toast(l10nNow.newOtpSent(_target));
    } catch (e) {
      _toast(_message(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _verify() async {
    if (_busy) return;
    final code = _ctrls.map((c) => c.text.trim()).join();
    if (!RegExp(r'^\d{6}$').hasMatch(code)) {
      _toast(
        widget.args.isPhone
            ? context.l10n.enterOtpMobile
            : context.l10n.enterOtpEmail,
      );
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() => _busy = true);
    try {
      if (widget.args.isPhone) {
        await Session.instance.verifyPhoneOtp(
          _sms!.verificationId,
          code,
          phone: widget.args.phone,
        );
      } else {
        await Session.instance.verifyEmailOtp(
          widget.args.email,
          code,
          register: widget.args.register,
        );
      }
      if (!mounted) return;
      LoginGate.done(context);
    } catch (e) {
      _toast(_message(e));
      if (mounted) setState(() => _busy = false);
    }
  }

  void _onDigit(int i, String v) {
    final digits = v.replaceAll(RegExp(r'\D'), '');
    if (digits.length > 1) {
      // Pasted the whole code into one box.
      for (var k = 0; k < 6; k++) {
        _ctrls[k].text = k < digits.length ? digits[k] : '';
      }
      if (digits.length >= 6) _verify();
      return;
    }
    if (digits.isNotEmpty && i < 5) _nodes[i + 1].requestFocus();
    if (digits.isEmpty && i > 0) _nodes[i - 1].requestFocus();
    if (digits.isNotEmpty && i == 5) _verify();
  }

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.of(context).padding.top;
    return Scaffold(
      backgroundColor: AppColors.surface,
      body: SingleChildScrollView(
        child: Column(
          children: [
            Container(
              height: 190 + top,
              width: double.infinity,
              decoration: const BoxDecoration(
                gradient: AppColors.headerGradient,
              ),
              child: Stack(
                children: [
                  const Positioned.fill(child: HeaderArt()),
                  Padding(
                    padding: EdgeInsets.fromLTRB(12, top + 10, 16, 16),
                    child: Stack(
                      children: [
                        Align(
                          alignment: Alignment.topLeft,
                          child: Container(
                            decoration: BoxDecoration(
                              color: AppColors.surface,
                              shape: BoxShape.circle,
                            ),
                            child: IconButton(
                              onPressed: () => Navigator.pop(context),
                              icon: Icon(
                                Icons.arrow_back,
                                color: AppColors.primaryDark,
                              ),
                            ),
                          ),
                        ),
                        const Align(
                          alignment: Alignment.topCenter,
                          child: Padding(
                            padding: EdgeInsets.only(top: 6),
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
              offset: const Offset(0, -30),
              child: Stack(
                clipBehavior: Clip.none,
                alignment: Alignment.topCenter,
                children: [
                  Container(
                    width: double.infinity,
                    margin: const EdgeInsets.only(top: 32),
                    decoration: BoxDecoration(
                      color: AppColors.surface,
                      borderRadius: BorderRadius.vertical(
                        top: Radius.circular(28),
                      ),
                    ),
                    padding: const EdgeInsets.fromLTRB(20, 52, 20, 20),
                    child: Column(
                      children: [
                        Text(
                          context.l10n.otpVerification,
                          style: TextStyle(
                            fontSize: 25,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          context.l10n.otpSentTo,
                          style: TextStyle(
                            fontSize: 15,
                            color: AppColors.textGrey,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              widget.args.isPhone
                                  ? Icons.phone_android
                                  : Icons.email_outlined,
                              size: 18,
                              color: AppColors.primaryDark,
                            ),
                            const SizedBox(width: 6),
                            Flexible(
                              child: Text(
                                _target,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 17,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            InkWell(
                              onTap: () => Navigator.pop(context),
                              child: Container(
                                padding: const EdgeInsets.all(5),
                                decoration: BoxDecoration(
                                  color: AppColors.tint,
                                  shape: BoxShape.circle,
                                ),
                                child: const Icon(
                                  Icons.edit,
                                  size: 14,
                                  color: AppColors.primary,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 22),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: List.generate(6, (i) {
                            return SizedBox(
                              width: 46,
                              height: 52,
                              child: TextField(
                                controller: _ctrls[i],
                                focusNode: _nodes[i],
                                textAlign: TextAlign.center,
                                keyboardType: TextInputType.number,
                                maxLength: i == 0 ? 6 : 1,
                                enabled: !_busy,
                                style: const TextStyle(
                                  fontSize: 22,
                                  fontWeight: FontWeight.w800,
                                ),
                                decoration: InputDecoration(
                                  counterText: '',
                                  contentPadding: EdgeInsets.zero,
                                  border: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(10),
                                    borderSide: BorderSide(
                                      color: AppColors.border,
                                    ),
                                  ),
                                ),
                                onChanged: (v) => _onDigit(i, v),
                              ),
                            );
                          }),
                        ),
                        const SizedBox(height: 18),
                        Wrap(
                          alignment: WrapAlignment.center,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            Text(
                              context.l10n.didntReceiveOtp,
                              style: TextStyle(fontSize: 14),
                            ),
                            GestureDetector(
                              onTap: _seconds == 0 && !_busy ? _resend : null,
                              child: Text(
                                _seconds > 0
                                    ? context.l10n.resendOtpIn('$_seconds')
                                    : context.l10n.resendOtp,
                                style: const TextStyle(
                                  color: AppColors.primary,
                                  fontWeight: FontWeight.w700,
                                  decoration: TextDecoration.underline,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 24),
                        GradientButton.blue(
                          label: _busy
                              ? context.l10n.pleaseWait
                              : context.l10n.verifyContinue,
                          trailingIcon: Icons.arrow_forward,
                          onTap: _verify,
                        ),
                        const SizedBox(height: 18),
                        TextButton.icon(
                          onPressed: () => Navigator.pop(context),
                          icon: const Icon(Icons.arrow_back, size: 18),
                          label: Text(context.l10n.backToLogin),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    width: 78,
                    height: 78,
                    decoration: BoxDecoration(
                      color: AppColors.surface,
                      shape: BoxShape.circle,
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.primary.withValues(alpha: 0.16),
                          blurRadius: 14,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.phonelink_lock_rounded,
                      size: 40,
                      color: AppColors.primary,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
