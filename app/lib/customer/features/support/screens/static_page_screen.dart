import 'package:flutter/material.dart';
import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class StaticPageScreen extends StatelessWidget {
  final String title;
  const StaticPageScreen({super.key, this.title = 'About Us'});

  @override
  Widget build(BuildContext context) {
    final content = _bodyFor(title);
    return HeaderScaffold(
      title: title,
      subtitle: AppConstants.company,
      headerHeight: 180,
      children: [
        AppCard(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title,
                  style: const TextStyle(
                      fontSize: 19, fontWeight: FontWeight.w800)),
              const SizedBox(height: 10),
              Text(content,
                  style: const TextStyle(
                      fontSize: 14, height: 1.55, color: AppColors.textDark)),
            ],
          ),
        ),
      ],
    );
  }

  String _bodyFor(String t) {
    if (t.contains('Privacy')) {
      return '${AppConstants.appName} respects your privacy. We collect only the details needed to book bus tickets, send boarding alerts, and process refunds securely.\n\n• Phone number & email are used for OTP login and ticket delivery.\n• Payment information is processed through encrypted gateways.\n• We never sell or share your personal details with third parties.';
    }
    if (t.contains('Terms')) {
      return 'Welcome to ${AppConstants.appName}.\n\n• Passengers must carry a valid Govt. photo ID during bus travel.\n• Reach your boarding point 15–20 minutes prior to departure.\n• Free cancellation is allowed up to 4 hours before departure unless specified otherwise by the bus operator.';
    }
    return '${AppConstants.appName} by ${AppConstants.company} makes intercity bus travel across India simple, fast, and reliable.\n\nSearch buses, pick your preferred seats, choose convenient boarding & dropping points, apply coupons, and get instant E-Tickets.\n\nSupport: ${AppConstants.supportEmail}\nPhone: ${AppConstants.supportPhone}';
  }
}
