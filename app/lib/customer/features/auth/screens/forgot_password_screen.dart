import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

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
      title: 'Forgot Password',
      subtitle: 'Reset your password via OTP verification',
      children: [
        SectionCard(
          title: 'Account Recovery',
          icon: Icons.lock_reset_rounded,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'Enter your registered mobile number or email address to receive an OTP.',
                style: TextStyle(color: AppColors.textGrey, fontSize: 13.5),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _ctrl,
                decoration: const InputDecoration(
                  hintText: 'Mobile number or Email',
                  prefixIcon: Icon(Icons.person_outline),
                ),
              ),
              const SizedBox(height: 18),
              GradientButton.blue(
                label: 'Send Recovery OTP',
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
