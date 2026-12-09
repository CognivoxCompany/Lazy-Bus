import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../core/network/api_client.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class ReferEarnScreen extends StatefulWidget {
  const ReferEarnScreen({super.key});

  @override
  State<ReferEarnScreen> createState() => _ReferEarnScreenState();
}

class _ReferEarnScreenState extends State<ReferEarnScreen> {
  Map<String, dynamic>? _data;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final d = await ApiClient.instance.get('/customer/referral');
      if (mounted) {
        setState(() {
          _data = d;
          _error = null;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(
          () => _error = e is ApiException
              ? e.message
              : context.l10n.errLoadReferral,
        );
      }
    }
  }

  void _toast(String msg) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(msg)));
  }

  static const _playStore =
      'https://play.google.com/store/apps/details?id=com.cognivox.lazybus';

  /// Play Store link that also carries the code (install referrer).
  String get _inviteLink {
    final code = (_data?['code'] as String?) ?? '';
    return '$_playStore&referrer=${Uri.encodeComponent('ref=$code')}';
  }

  /// "Book bus tickets on LazyBus with my code X and get ₹100 after your
  /// first trip! Download the app: (Play Store link)"
  String get _inviteText {
    final code = (_data?['code'] as String?) ?? '';
    if (code.isEmpty) return '';
    final friend = ((_data?['reward'] as Map?)?['friendText'] as String?) ?? '';
    return 'Book bus tickets on LazyBus with my code $code'
        '${friend.isNotEmpty ? ' and get $friend' : ''} after your first trip! '
        'Download the app: $_inviteLink';
  }

  /// Copies the invite message (code + Play Store link).
  void _copyInvite() {
    final text = _inviteText;
    if (text.isEmpty) return;
    Clipboard.setData(ClipboardData(text: text));
    _toast(context.l10n.inviteLinkCopied);
  }

  /// Phone's own share sheet (any app).
  Future<void> _shareMore() async {
    final text = _inviteText;
    if (text.isEmpty) return;
    await SharePlus.instance.share(ShareParams(text: text));
  }

  /// Opens [app] with the message ready; if it is not there, tries [web],
  /// else copies the message.
  Future<void> _openApp(String app, Uri uri, [Uri? web]) async {
    if (_inviteText.isEmpty) return;
    try {
      if (await launchUrl(uri, mode: LaunchMode.externalApplication)) return;
    } catch (_) {}
    if (web != null) {
      try {
        if (await launchUrl(web, mode: LaunchMode.externalApplication)) {
          return;
        }
      } catch (_) {}
    }
    Clipboard.setData(ClipboardData(text: _inviteText));
    if (mounted) _toast(context.l10n.appNotInstalled(app));
  }

  void _shareWhatsApp() {
    final t = Uri.encodeComponent(_inviteText);
    _openApp(
      'WhatsApp',
      Uri.parse('whatsapp://send?text=$t'),
      Uri.parse('https://wa.me/?text=$t'),
    );
  }

  void _shareTelegram() {
    final link = Uri.encodeComponent(_inviteLink);
    final t = Uri.encodeComponent(
      _inviteText.replaceFirst(' $_inviteLink', ''),
    );
    _openApp(
      'Telegram',
      Uri.parse('tg://msg_url?url=$link&text=$t'),
      Uri.parse('https://t.me/share/url?url=$link&text=$t'),
    );
  }

  /// Messages app with the text ready; pick the contact there.
  void _shareContacts() {
    _openApp(
      context.l10n.shareContacts,
      Uri.parse('sms:?body=${Uri.encodeComponent(_inviteText)}'),
    );
  }

  String _date(String? iso) {
    final d = DateTime.tryParse(iso ?? '')?.toLocal();
    if (d == null) return '';
    return '${d.day.toString().padLeft(2, '0')} ${monthShort(d.month)} ${d.year}';
  }

  void _enterCode() {
    final ctrl = TextEditingController();
    var busy = false;
    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => AlertDialog(
          title: Text(context.l10n.enterFriendsCode),
          content: TextField(
            controller: ctrl,
            textCapitalization: TextCapitalization.characters,
            decoration: const InputDecoration(hintText: 'e.g. RAHUL7K2Q'),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: Text(context.l10n.cancel),
            ),
            ElevatedButton(
              onPressed: busy
                  ? null
                  : () async {
                      final code = ctrl.text.trim();
                      if (code.length < 4) {
                        return _toast(context.l10n.enterReferralCode);
                      }
                      setLocal(() => busy = true);
                      try {
                        final d = await ApiClient.instance.post(
                          '/customer/referral/apply',
                          {'code': code},
                        );
                        if (ctx.mounted) Navigator.pop(ctx);
                        if (mounted) setState(() => _data = d);
                        _toast(l10nNow.codeAppliedReward);
                      } catch (e) {
                        setLocal(() => busy = false);
                        _toast(
                          e is ApiException ? e.message : l10nNow.errApplyCode,
                        );
                      }
                    },
              child: Text(busy ? context.l10n.applying : context.l10n.apply),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final d = _data;
    final code = (d?['code'] as String?) ?? (_error != null ? '—' : '…');
    final stats = (d?['stats'] as Map?) ?? const {};
    final rw = (d?['reward'] as Map?) ?? const {};
    final you = referralRewardText(
      context,
      (rw['you'] as Map?) ??
          {'type': 'flat', 'value': d?['rewardPerReferral'] ?? 100},
    );
    final friend = rw['friend'] is Map
        ? referralRewardText(context, rw['friend'] as Map)
        : null;
    final enabled = d?['enabled'] != false;
    final terms = ((d?['terms'] as String?) ?? '').trim();
    final minTrip = (d?['minTripAmount'] as num?)?.round() ?? 0;
    final earned = '₹${(stats['totalEarned'] as num?)?.toInt() ?? 0}';
    final history = ((d?['history'] as List?) ?? const []).cast<Map>();
    return HeaderScaffold(
      title: context.l10n.referEarn,
      subtitle: context.l10n.referSub,
      headerHeight: 195,
      children: [
        AppCard(
          color: AppColors.purpleLight,
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      context.l10n.inviteEarnRewards,
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    SizedBox(height: 6),
                    Text(
                      context.l10n.referGetPerFriend(you),
                      style: TextStyle(fontSize: 12.5),
                    ),
                    if (friend != null) ...[
                      const SizedBox(height: 4),
                      Text(
                        context.l10n.referFriendGets(friend),
                        style: TextStyle(
                          fontSize: 12,
                          color: AppColors.textGrey,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 10),
              Container(
                width: 78,
                height: 78,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.7),
                  borderRadius: BorderRadius.circular(18),
                ),
                child: const Icon(
                  Icons.card_giftcard_rounded,
                  color: AppColors.purple,
                  size: 48,
                ),
              ),
            ],
          ),
        ),
        if (d != null && !enabled)
          AppCard(
            color: AppColors.orangeLight,
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                const Icon(Icons.pause_circle_outline, color: AppColors.orange),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    context.l10n.referPaused,
                    style: const TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
          ),
        AppCard(
          padding: const EdgeInsets.all(14),
          child: Column(
            children: [
              Row(
                children: [
                  Expanded(
                    flex: 6,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          context.l10n.yourReferralCode,
                          style: TextStyle(
                            fontSize: 12,
                            color: AppColors.textGrey,
                          ),
                        ),
                        const SizedBox(height: 4),
                        InkWell(
                          onTap: () {
                            if (d == null) return;
                            Clipboard.setData(ClipboardData(text: code));
                            _toast(context.l10n.referralCodeCopied);
                          },
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 9,
                            ),
                            decoration: BoxDecoration(
                              color: AppColors.background,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: AppColors.primary,
                                style: BorderStyle.solid,
                              ),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Flexible(
                                  child: Text(
                                    code,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.w900,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 4),
                                Icon(
                                  Icons.copy,
                                  color: AppColors.primary,
                                  size: 18,
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    flex: 4,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          context.l10n.yourEarnings,
                          style: TextStyle(
                            fontSize: 12,
                            color: AppColors.textGrey,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Row(
                          children: [
                            const Icon(
                              Icons.account_balance_wallet_outlined,
                              color: AppColors.green,
                            ),
                            const SizedBox(width: 6),
                            Text(
                              earned,
                              style: const TextStyle(
                                fontSize: 22,
                                fontWeight: FontWeight.w900,
                                color: AppColors.green,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              if (enabled) ...[
                const SizedBox(height: 14),
                GradientButton.blue(
                  label: context.l10n.inviteFriendsNow,
                  icon: Icons.share_outlined,
                  height: 46,
                  fontSize: 15,
                  onTap: _shareMore,
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: _shareIcon(
                        Icons.chat,
                        'WhatsApp',
                        AppColors.green,
                        _shareWhatsApp,
                      ),
                    ),
                    Expanded(
                      child: _shareIcon(
                        Icons.send,
                        'Telegram',
                        const Color(0xFF0088CC),
                        _shareTelegram,
                      ),
                    ),
                    Expanded(
                      child: _shareIcon(
                        Icons.link,
                        context.l10n.shareLink,
                        AppColors.primary,
                        _copyInvite,
                      ),
                    ),
                    Expanded(
                      child: _shareIcon(
                        Icons.person_outline,
                        context.l10n.shareContacts,
                        AppColors.orange,
                        _shareContacts,
                      ),
                    ),
                    Expanded(
                      child: _shareIcon(
                        Icons.more_horiz,
                        context.l10n.shareMore,
                        AppColors.textGrey,
                        _shareMore,
                      ),
                    ),
                  ],
                ),
              ],
              if (d?['canApplyCode'] == true)
                TextButton(
                  onPressed: _enterCode,
                  child: Text(context.l10n.haveReferralCode),
                ),
              if (d?['referredBy'] is Map)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(
                    context.l10n.joinedWithCode(
                      '${(d!['referredBy'] as Map)['name']}',
                    ),
                    style: TextStyle(fontSize: 12, color: AppColors.textGrey),
                  ),
                ),
              if (_error != null)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: TextButton(
                    onPressed: _load,
                    child: Text(context.l10n.tapToRetry('$_error')),
                  ),
                ),
            ],
          ),
        ),
        SectionTitle(context.l10n.howItWorks),
        AppCard(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
          child: Row(
            // All three steps start at the top, arrows sit beside the icons.
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _step(
                Icons.person_add_outlined,
                context.l10n.stepInvite,
                context.l10n.stepInviteDesc,
                AppColors.purple,
              ),
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Icon(
                  Icons.arrow_forward_rounded,
                  size: 16,
                  color: AppColors.textGrey,
                ),
              ),
              _step(
                Icons.directions_bus_outlined,
                context.l10n.stepFriendBooks,
                context.l10n.stepFriendBooksDesc,
                AppColors.primary,
              ),
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Icon(
                  Icons.arrow_forward_rounded,
                  size: 16,
                  color: AppColors.textGrey,
                ),
              ),
              _step(
                Icons.card_giftcard_outlined,
                context.l10n.stepEarn,
                context.l10n.youGetReward(you),
                AppColors.green,
              ),
            ],
          ),
        ),
        SectionTitle(context.l10n.yourReferralStats),
        Row(
          children: [
            StatBox(
              icon: Icons.groups,
              value: '${stats['invited'] ?? 0}',
              label: context.l10n.friendsInvited,
              color: AppColors.primary,
              bg: AppColors.surface,
            ),
            StatBox(
              icon: Icons.local_offer,
              value: '${stats['completed'] ?? 0}',
              label: context.l10n.tripsDone,
              color: AppColors.green,
              bg: AppColors.surface,
            ),
            StatBox(
              icon: Icons.monetization_on,
              value: earned,
              label: context.l10n.totalEarned,
              color: AppColors.orange,
              bg: AppColors.surface,
            ),
          ],
        ),
        if (minTrip > 0)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(
              context.l10n.referMinTrip('$minTrip'),
              style: TextStyle(fontSize: 12, color: AppColors.textGrey),
            ),
          ),
        const SizedBox(height: 10),
        SectionTitle(context.l10n.rewardsHistory),
        AppCard(
          padding: EdgeInsets.zero,
          child: history.isEmpty
              ? Padding(
                  padding: EdgeInsets.all(16),
                  child: Text(
                    context.l10n.noRewardsYet,
                    style: TextStyle(fontSize: 12.5, color: AppColors.textGrey),
                  ),
                )
              : Column(
                  children: [
                    for (var i = 0; i < history.length; i++) ...[
                      if (i > 0) const Divider(height: 1),
                      MenuTile(
                        dense: true,
                        icon: history[i]['status'] == 'rewarded'
                            ? Icons.card_giftcard
                            : Icons.hourglass_top_rounded,
                        title: '${history[i]['title']}',
                        subtitle: '${history[i]['subtitle']}',
                        trailing: Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              '${history[i]['status'] == 'rewarded' ? '+' : ''}₹${history[i]['amount']}',
                              style: TextStyle(
                                color: history[i]['status'] == 'rewarded'
                                    ? AppColors.green
                                    : AppColors.textGrey,
                                fontWeight: FontWeight.w900,
                                fontSize: 15,
                              ),
                            ),
                            Text(
                              _date(history[i]['date'] as String?),
                              style: TextStyle(
                                fontSize: 11,
                                color: AppColors.textGrey,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ],
                ),
        ),
        if (terms.isNotEmpty) ...[
          SectionTitle(context.l10n.referTerms),
          AppCard(
            padding: const EdgeInsets.all(14),
            child: Text(
              terms,
              style: TextStyle(
                fontSize: 12,
                height: 1.5,
                color: AppColors.textGrey,
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _shareIcon(
    IconData icon,
    String label,
    Color color,
    VoidCallback onTap,
  ) {
    return InkWell(
      onTap: onTap,
      child: Column(
        children: [
          CircleAvatar(
            radius: 18,
            backgroundColor: color.withValues(alpha: 0.14),
            child: Icon(icon, color: color, size: 19),
          ),
          const SizedBox(height: 4),
          Text(label, style: const TextStyle(fontSize: 10.5)),
        ],
      ),
    );
  }

  Widget _step(IconData icon, String title, String sub, Color c) {
    return Expanded(
      child: Column(
        children: [
          CircleAvatar(
            radius: 18,
            backgroundColor: c.withValues(alpha: 0.12),
            child: Icon(icon, color: c, size: 20),
          ),
          const SizedBox(height: 6),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800),
          ),
          Text(
            sub,
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 10, color: AppColors.textGrey),
          ),
        ],
      ),
    );
  }
}
