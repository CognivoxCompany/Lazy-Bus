import 'package:flutter/material.dart';
import '../../../../core/constants/app_constants.dart';
import '../../../../core/network/content_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

/// About Us / Privacy Policy / Terms & Conditions. Text comes from the admin CMS
/// (Content → Pages); the built-in text below is shown until a page is published
/// or when the phone is offline.
class StaticPageScreen extends StatefulWidget {
  final String title;
  const StaticPageScreen({super.key, this.title = 'About Us'});

  @override
  State<StaticPageScreen> createState() => _StaticPageScreenState();
}

class _StaticPageScreenState extends State<StaticPageScreen> {
  CmsPage? _page;
  bool _loading = true;

  String get title => widget.title;

  String get _slug {
    if (title.contains('Privacy')) return 'privacy';
    if (title.contains('Terms')) return 'terms';
    if (title.contains('Cancellation') || title.contains('Refund')) return 'cancellation-policy';
    if (title.contains('Contact')) return 'contact';
    return 'about';
  }

  @override
  void initState() {
    super.initState();
    ContentApi.instance.page(_slug).then((p) {
      if (mounted) setState(() => _page = p);
    }, onError: (_) {}).whenComplete(() {
      if (mounted) setState(() => _loading = false);
    });
  }

  @override
  Widget build(BuildContext context) {
    final page = _page;
    final body = page != null && page.body.trim().isNotEmpty ? page.body : _bodyFor(title);
    final updated = page?.updatedAt;
    return HeaderScaffold(
      title: _displayTitle,
      subtitle: AppConstants.company,
      headerHeight: 180,
      children: [
        AppCard(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(page?.title.isNotEmpty == true ? page!.title : _displayTitle,
                  style: const TextStyle(
                      fontSize: 19, fontWeight: FontWeight.w800)),
              if (updated != null)
                Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Text(context.l10n.lastUpdated(prettyDate(apiDate(updated))),
                      style: const TextStyle(fontSize: 11.5, color: AppColors.textGrey)),
                ),
              const SizedBox(height: 10),
              if (_loading)
                const Padding(
                  padding: EdgeInsets.all(24),
                  child: Center(child: CircularProgressIndicator()),
                )
              else
                ..._render(body),
            ],
          ),
        ),
      ],
    );
  }

  /// Plain text with light markup: "## " / "# " headings, "- " / "• " / "* " bullets,
  /// blank line = paragraph break.
  List<Widget> _render(String text) {
    const para = TextStyle(fontSize: 14, height: 1.55, color: AppColors.textDark);
    final out = <Widget>[];
    for (final raw in text.replaceAll('\r\n', '\n').split('\n')) {
      final line = raw.trimRight();
      final t = line.trimLeft();
      if (t.isEmpty) {
        out.add(const SizedBox(height: 8));
      } else if (t.startsWith('#')) {
        out.add(Padding(
          padding: const EdgeInsets.only(top: 6, bottom: 2),
          child: Text(t.replaceFirst(RegExp(r'^#+\s*'), ''),
              style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800)),
        ));
      } else if (RegExp(r'^[-•*]\s+').hasMatch(t)) {
        out.add(Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 2),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('•  ', style: para),
              Expanded(child: Text(t.replaceFirst(RegExp(r'^[-•*]\s+'), ''), style: para)),
            ],
          ),
        ));
      } else {
        out.add(Text(t, style: para));
      }
    }
    return out;
  }

  /// Built-in text, shown until the page is published in the admin CMS.
  String _bodyFor(String t) {
    final l = context.l10n;
    if (t.contains('Privacy')) return l.staticPrivacyBody(AppConstants.appName);
    if (t.contains('Terms')) return l.staticTermsBody(AppConstants.appName);
    return l.staticAboutBody(
      AppConstants.appName,
      AppConstants.company,
      AppConstants.supportEmail,
      AppConstants.supportPhone,
    );
  }

  /// Page name in the app's language (the route passes the English name).
  String get _displayTitle => switch (_slug) {
        'privacy' => context.l10n.privacyPolicy,
        'terms' => context.l10n.termsConditions,
        'cancellation-policy' => context.l10n.cancellationPolicy,
        'contact' => context.l10n.contactUs,
        _ => context.l10n.aboutUs,
      };
}
