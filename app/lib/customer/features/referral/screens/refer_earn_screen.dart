import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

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
      if (mounted) setState(() { _data = d; _error = null; });
    } catch (e) {
      if (mounted) setState(() => _error = e is ApiException ? e.message : 'Could not load your referral details.');
    }
  }

  void _toast(String msg) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(msg)));
  }

  /// Copies the invite message (code + link) so it can be pasted in any app.
  void _copyInvite() {
    final text = (_data?['shareText'] as String?) ?? '';
    if (text.isEmpty) return;
    Clipboard.setData(ClipboardData(text: text));
    _toast('Invite message copied! Paste it in WhatsApp, Telegram or any app.');
  }

  String _date(String? iso) {
    final d = DateTime.tryParse(iso ?? '')?.toLocal();
    if (d == null) return '';
    const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return '${d.day.toString().padLeft(2, '0')} ${m[d.month - 1]} ${d.year}';
  }

  void _enterCode() {
    final ctrl = TextEditingController();
    var busy = false;
    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => AlertDialog(
          title: const Text("Enter a friend's code"),
          content: TextField(
            controller: ctrl,
            textCapitalization: TextCapitalization.characters,
            decoration: const InputDecoration(hintText: 'e.g. RAHUL7K2Q'),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            ElevatedButton(
              onPressed: busy
                  ? null
                  : () async {
                      final code = ctrl.text.trim();
                      if (code.length < 4) return _toast('Enter the referral code.');
                      setLocal(() => busy = true);
                      try {
                        final d = await ApiClient.instance.post('/customer/referral/apply', {'code': code});
                        if (ctx.mounted) Navigator.pop(ctx);
                        if (mounted) setState(() => _data = d);
                        _toast('Code applied! You both get the reward after your first trip.');
                      } catch (e) {
                        setLocal(() => busy = false);
                        _toast(e is ApiException ? e.message : 'Could not apply the code.');
                      }
                    },
              child: Text(busy ? 'Applying…' : 'Apply'),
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
    final reward = (d?['rewardPerReferral'] as num?)?.toInt() ?? 100;
    final earned = '₹${(stats['totalEarned'] as num?)?.toInt() ?? 0}';
    final history = ((d?['history'] as List?) ?? const []).cast<Map>();
    return HeaderScaffold(
      title: 'Refer & Earn',
      subtitle: 'Invite your friends, they book and you both earn rewards!',
      headerHeight: 195,
      children: [
        AppCard(
          color: const Color(0xFFEDE8FC),
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Invite Friends &\nEarn Rewards!',
                        style: TextStyle(
                            fontSize: 20, fontWeight: FontWeight.w900)),
                    SizedBox(height: 6),
                    Text(
                      'Get ₹100 for every friend who completes their first bus trip.',
                      style: TextStyle(fontSize: 12.5),
                    ),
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
                child: const Icon(Icons.card_giftcard_rounded,
                    color: AppColors.purple, size: 48),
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
                        const Text('Your Referral Code',
                            style: TextStyle(
                                fontSize: 12, color: AppColors.textGrey)),
                        const SizedBox(height: 4),
                        InkWell(
                          onTap: () {
                            if (d == null) return;
                            Clipboard.setData(ClipboardData(text: code));
                            _toast('Referral code copied!');
                          },
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 12, vertical: 9),
                            decoration: BoxDecoration(
                              color: AppColors.background,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                  color: AppColors.primary,
                                  style: BorderStyle.solid),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Flexible(
                                  child: Text(code,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                          fontSize: 16,
                                          fontWeight: FontWeight.w900)),
                                ),
                                const 
                                SizedBox(width: 4),
                                Icon(Icons.copy,
                                    color: AppColors.primary, size: 18),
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
                        const Text('Your Earnings',
                            style: TextStyle(
                                fontSize: 12, color: AppColors.textGrey)),
                        const SizedBox(height: 6),
                        Row(
                          children: [
                            const Icon(Icons.account_balance_wallet_outlined,
                                color: AppColors.green),
                            const SizedBox(width: 6),
                            Text(earned,
                                style: const TextStyle(
                                    fontSize: 22,
                                    fontWeight: FontWeight.w900,
                                    color: AppColors.green)),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              GradientButton.blue(
                label: 'Invite Friends Now',
                icon: Icons.share_outlined,
                height: 46,
                fontSize: 15,
                onTap: _copyInvite,
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(child: _shareIcon(Icons.chat, 'WhatsApp', AppColors.green)),
                  Expanded(child: _shareIcon(Icons.send, 'Telegram', const Color(0xFF0088CC))),
                  Expanded(child: _shareIcon(Icons.link, 'Link', AppColors.primary)),
                  Expanded(child: _shareIcon(Icons.person_outline, 'Contacts', AppColors.orange)),
                  Expanded(child: _shareIcon(Icons.more_horiz, 'More', AppColors.textGrey)),
                ],
              ),
              if (d?['canApplyCode'] == true)
                TextButton(
                  onPressed: _enterCode,
                  child: const Text("Have a friend's referral code? Enter it"),
                ),
              if (d?['referredBy'] is Map)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(
                    "Joined with ${(d!['referredBy'] as Map)['name']}'s code",
                    style: const TextStyle(fontSize: 12, color: AppColors.textGrey),
                  ),
                ),
              if (_error != null)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: TextButton(onPressed: _load, child: Text('$_error  Tap to retry.')),
                ),
            ],
          ),
        ),
        const SectionTitle('How It Works?'),
        AppCard(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
          child: Row(
            children: [
              _step(Icons.person_add_outlined, '1. Invite',
                  'Share your referral code or link', AppColors.purple),
              const Icon(Icons.arrow_forward, size: 16),
              _step(Icons.directions_bus_outlined, '2. Friend Books',
                  'Friend completes first bus trip', AppColors.primary),
              const Icon(Icons.arrow_forward, size: 16),
              _step(Icons.card_giftcard_outlined, '3. Earn Rewards',
                  'You both get ₹$reward', AppColors.green),
            ],
          ),
        ),
        const SectionTitle('Your Referral Stats'),
        Row(
          children: [
            StatBox(
              icon: Icons.groups,
              value: '${stats['invited'] ?? 0}',
              label: 'Friends Invited',
              color: AppColors.primary,
              bg: AppColors.tint,
            ),
            StatBox(
              icon: Icons.local_offer,
              value: '${stats['completed'] ?? 0}',
              label: 'Trips Done',
              color: AppColors.green,
              bg: AppColors.greenLight,
            ),
            StatBox(
              icon: Icons.monetization_on,
              value: earned,
              label: 'Total Earned',
              color: AppColors.orange,
              bg: AppColors.orangeLight,
            ),
          ],
        ),
        const SizedBox(height: 10),
        const SectionTitle('Rewards History'),
        AppCard(
          padding: EdgeInsets.zero,
          child: history.isEmpty
              ? const Padding(
                  padding: EdgeInsets.all(16),
                  child: Text('No rewards yet. Invite a friend to get started!',
                      style: TextStyle(fontSize: 12.5, color: AppColors.textGrey)),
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
                                    fontSize: 15)),
                            Text(_date(history[i]['date'] as String?),
                                style: const TextStyle(
                                    fontSize: 11, color: AppColors.textGrey)),
                          ],
                        ),
                      ),
                    ],
                  ],
                ),
        ),
      ],
    );
  }

  Widget _shareIcon(IconData icon, String label, Color color) {
    return InkWell(
      onTap: _copyInvite,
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
          Text(title,
              textAlign: TextAlign.center,
              style: const TextStyle(
                  fontSize: 11.5, fontWeight: FontWeight.w800)),
          Text(sub,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 10, color: AppColors.textGrey)),
        ],
      ),
    );
  }
}
