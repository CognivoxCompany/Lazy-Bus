import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../../core/constants/app_constants.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/network/content_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../widgets/support_widgets.dart';
import 'live_chat_screen.dart';
import 'my_requests_screen.dart';

class HelpSupportScreen extends StatefulWidget {
  const HelpSupportScreen({super.key});

  @override
  State<HelpSupportScreen> createState() => _HelpSupportScreenState();
}

class _HelpSupportScreenState extends State<HelpSupportScreen> {
  /// FAQs shown on this screen; the rest open from "View All".
  static const _faqPreview = 5;

  SiteInfo? _site;
  List<Faq>? _faqs;

  @override
  void initState() {
    super.initState();
    ContentApi.instance.siteInfo().then((s) {
      if (mounted) setState(() => _site = s);
    }, onError: (_) {});
    ContentApi.instance.faqs().then((f) {
      if (mounted) setState(() => _faqs = f);
    }, onError: (_) {});
  }

  String get _phone => _site?.supportPhone.isNotEmpty == true ? _site!.supportPhone : AppConstants.supportPhone;
  String get _email => _site?.supportEmail.isNotEmpty == true ? _site!.supportEmail : AppConstants.supportEmail;
  String get _phoneDigits {
    final d = _phone.replaceAll(RegExp(r'\D'), '');
    return d.length == 10 ? '91$d' : d;
  }

  /// CMS FAQs; built-in answers until the admin adds some (or when offline).
  List<Faq> get _allFaqs {
    final live = _faqs;
    if (live != null && live.isNotEmpty) return live;
    final hours = _site?.cancellationCutoffHours ?? 4;
    return DummyData.faqs.map((f) {
      if (f[0].startsWith('Can I cancel')) {
        return Faq('Can I cancel my booking?',
            'Yes. Open My Bookings and cancel up to $hours hours before departure. The refund goes back to your original payment method.', '');
      }
      return Faq(f[0], f[1], '');
    }).toList();
  }

  Future<void> _launch(Uri uri, String what) async {
    try {
      final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
      if (!ok && mounted) supportToast(context, 'Could not open $what on this phone.');
    } catch (_) {
      if (mounted) supportToast(context, 'Could not open $what on this phone.');
    }
  }

  void _call() => _launch(Uri(scheme: 'tel', path: '+$_phoneDigits'), 'the dialer');

  void _whatsApp() => _launch(
        Uri.https('wa.me', '/$_phoneDigits', {'text': 'Hi ${AppConstants.appName} support, I need help with '}),
        'WhatsApp',
      );

  void _mail() => _launch(
        Uri(scheme: 'mailto', path: _email, query: 'subject=${Uri.encodeComponent('${AppConstants.appName} support')}'),
        'your email app',
      );

  void _liveChat() => Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => const LiveChatScreen()),
      );

  static String _err(Object e) =>
      e is ApiException ? e.message : 'Could not reach LazyBus. Check your internet and try again.';

  void _toast(BuildContext context, String msg) => supportToast(context, msg);

  void _showFeedbackDialog(BuildContext context) {
    final ctrl = TextEditingController();
    var busy = false;
    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => AlertDialog(
          title: const Text('Send Feedback'),
          content: TextField(
            controller: ctrl,
            maxLines: 3,
            maxLength: 2000,
            decoration: const InputDecoration(
                hintText: 'Share your experience or suggestions...'),
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            ElevatedButton(
              onPressed: busy
                  ? null
                  : () async {
                      final text = ctrl.text.trim();
                      if (text.length < 5) {
                        _toast(context, 'Please write a little more (at least 5 characters).');
                        return;
                      }
                      setLocal(() => busy = true);
                      try {
                        await ApiClient.instance.post('/customer/feedback', {'message': text});
                        if (ctx.mounted) Navigator.pop(ctx);
                        if (context.mounted) _toast(context, 'Thanks for your feedback!');
                      } catch (e) {
                        setLocal(() => busy = false);
                        if (context.mounted) _toast(context, _err(e));
                      }
                    },
              child: Text(busy ? 'Sending…' : 'Submit'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _faqTile(Faq f) => ExpansionTile(
        leading: Icon(Icons.help_outline, color: AppColors.primaryDark),
        title: Text(f.question,
            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5)),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        expandedCrossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(f.answer,
              style: TextStyle(fontSize: 12.5, color: AppColors.textGrey)),
        ],
      );

  void _allFaqsSheet() {
    final faqs = _allFaqs;
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: AppColors.surface,
      builder: (ctx) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.75,
        maxChildSize: 0.95,
        builder: (ctx, scroll) => ListView(
          controller: scroll,
          padding: const EdgeInsets.only(bottom: 24),
          children: [
            const Padding(
              padding: EdgeInsets.fromLTRB(16, 0, 16, 8),
              child: Text('Frequently Asked Questions',
                  style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
            ),
            for (final f in faqs) _faqTile(f),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return HeaderScaffold(
      title: 'Help & Support',
      subtitle: "We're here to help you, anytime!",
      headerHeight: 190,
      children: [
        AppCard(
          color: AppColors.blueLight,
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              Container(
                width: 60,
                height: 60,
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.support_agent_rounded,
                    color: AppColors.primary, size: 38),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('How can we help you?',
                        style: TextStyle(
                            fontSize: 18, fontWeight: FontWeight.w800)),
                    SizedBox(height: 3),
                    Text('Get support for booking, payments, refunds and more.',
                        style: TextStyle(
                            fontSize: 12.5, color: AppColors.textGrey)),
                  ],
                ),
              ),
            ],
          ),
        ),
        Row(
          children: [
            _contactTile(Icons.call_outlined, 'Call Us', _phone,
                AppColors.primary, _call),
            _contactTile(Icons.chat_bubble_outline, 'WhatsApp',
                'Chat with us', AppColors.green, _whatsApp),
            _contactTile(Icons.email_outlined, 'Email Us', _email,
                AppColors.purple, _mail),
            _contactTile(Icons.forum_outlined, 'Live Chat',
                'Chat now', AppColors.orange, _liveChat),
          ],
        ),
        const SizedBox(height: 12),
        SectionTitle('Frequently Asked Questions (FAQs)',
            action: _allFaqs.length > _faqPreview ? 'View All' : null,
            onAction: _allFaqsSheet),
        AppCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: _allFaqs.take(_faqPreview).map(_faqTile).toList(),
          ),
        ),
        AppCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              MenuTile(
                dense: true,
                icon: Icons.confirmation_number_outlined,
                iconColor: AppColors.orange,
                title: 'My Requests',
                subtitle: 'Track replies on your support requests',
                onTap: () => Navigator.push(context,
                    MaterialPageRoute(builder: (_) => const MyRequestsScreen())),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.feedback_outlined,
                iconColor: AppColors.purple,
                title: 'Send Feedback',
                subtitle: 'Share your experience and suggestions',
                onTap: () => _showFeedbackDialog(context),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.business_outlined,
                iconColor: AppColors.primary,
                title: 'About Us',
                subtitle: 'Know more about ${AppConstants.appName}',
                onTap: () => Navigator.pushNamed(context, '/static',
                    arguments: 'About Us'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.verified_user_outlined,
                iconColor: AppColors.green,
                title: 'Privacy Policy',
                subtitle: 'How we collect, use and protect your data',
                onTap: () => Navigator.pushNamed(context, '/static',
                    arguments: 'Privacy Policy'),
              ),
              const Divider(height: 1),
              MenuTile(
                dense: true,
                icon: Icons.description_outlined,
                iconColor: AppColors.primary,
                title: 'Terms & Conditions',
                subtitle: 'Rules and guidelines for using ${AppConstants.appName}',
                onTap: () => Navigator.pushNamed(context, '/static',
                    arguments: 'Terms & Conditions'),
              ),
            ],
          ),
        ),
        AppCard(
          color: AppColors.blueLight,
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              const Icon(Icons.assignment_outlined,
                  color: AppColors.primary, size: 36),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Still need help?',
                        style: TextStyle(
                            fontWeight: FontWeight.w800, fontSize: 15)),
                    Text('Raise a support request and our team will get back shortly.',
                        style: TextStyle(
                            fontSize: 11.5, color: AppColors.textGrey)),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              SizedBox(
                width: 132,
                child: GradientButton.blue(
                  label: 'Raise Request',
                  icon: Icons.add_circle_outline,
                  height: 40,
                  fontSize: 12,
                  onTap: () => showRaiseRequestDialog(context),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _contactTile(IconData icon, String title, String sub, Color color,
      VoidCallback onTap) {
    return Expanded(
      child: AppCard(
        onTap: onTap,
        margin: const EdgeInsets.symmetric(horizontal: 3),
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
        radius: 12,
        child: Column(
          children: [
            Icon(icon, color: color, size: 25),
            const SizedBox(height: 4),
            Text(title,
                style: const TextStyle(
                    fontWeight: FontWeight.w800, fontSize: 11.5)),
            Text(sub,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                    fontSize: 9.5, color: AppColors.textGrey)),
          ],
        ),
      ),
    );
  }
}
