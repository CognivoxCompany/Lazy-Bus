import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _ctrl = TextEditingController();

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return HeaderScaffold(
      title: context.l10n.forgotPassword,
      subtitle: context.l10n.forgotSubtitle,
      children: [
        SectionCard(
          title: context.l10n.accountRecovery,
          icon: Icons.lock_reset_rounded,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                context.l10n.forgotHint,
                style: TextStyle(color: AppColors.textGrey, fontSize: 13.5),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _ctrl,
                decoration: InputDecoration(
                  hintText: context.l10n.mobileOrEmail,
                  prefixIcon: Icon(Icons.person_outline),
                ),
              ),
              const SizedBox(height: 18),
              GradientButton.blue(
                label: context.l10n.sendRecoveryOtp,
                trailingIcon: Icons.arrow_forward,
                onTap: () {
                  final target = _ctrl.text.trim().isEmpty
                      ? '+91 98765 43210'
                      : _ctrl.text.trim();
                  Navigator.pushNamed(context, '/otp', arguments: target);
                },
              ),
            ],
          ),
        ),
      ],
    );
  }
}
