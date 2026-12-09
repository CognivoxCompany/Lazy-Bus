import 'package:flutter/material.dart';

import '../../../../core/network/account_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../l10n/l10n.dart';

/// Settings → Login Activity: recent logins, log out one device or all others.
Future<void> showLoginActivity(BuildContext context) =>
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => const _LoginActivitySheet(),
    );

class _LoginActivitySheet extends StatefulWidget {
  const _LoginActivitySheet();

  @override
  State<_LoginActivitySheet> createState() => _LoginActivitySheetState();
}

class _LoginActivitySheetState extends State<_LoginActivitySheet> {
  final _api = AccountApi.instance;
  List<LoginSession>? _list;
  String? _error;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _error = null);
    try {
      final list = await _api.sessions();
      if (mounted) setState(() => _list = list);
    } catch (e) {
      if (mounted) setState(() => _error = '$e');
    }
  }

  String _when(DateTime? t) {
    if (t == null) return '';
    final h = t.hour % 12 == 0 ? 12 : t.hour % 12;
    return '${t.day} ${monthShort(t.month)} ${t.year}, '
        '${h.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')} ${t.hour >= 12 ? 'PM' : 'AM'}';
  }

  Future<void> _run(Future<String> Function() task) async {
    setState(() => _busy = true);
    try {
      final msg = await task();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('$e')));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final list = _list;
    final others =
        list?.where((s) => !s.current && s.status == 'active').length ?? 0;
    return ConstrainedBox(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.8,
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              context.l10n.loginActivity,
              style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
            ),
            Text(
              context.l10n.loginActivitySheetSub,
              style: TextStyle(fontSize: 12.5, color: AppColors.textGrey),
            ),
            const SizedBox(height: 10),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.all(12),
                child: Text(
                  _error!,
                  style: const TextStyle(color: AppColors.red),
                ),
              )
            else if (list == null)
              const Padding(
                padding: EdgeInsets.all(24),
                child: Center(child: CircularProgressIndicator()),
              )
            else
              Flexible(
                child: ListView.separated(
                  shrinkWrap: true,
                  itemCount: list.length,
                  separatorBuilder: (_, _) => const Divider(height: 1),
                  itemBuilder: (_, i) {
                    final s = list[i];
                    final active = s.status == 'active';
                    return ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: Icon(
                        s.device.contains('app') ||
                                s.device.contains('Android') ||
                                s.device.contains('iPhone')
                            ? Icons.phone_android
                            : Icons.computer,
                        color: active ? AppColors.primary : AppColors.textGrey,
                      ),
                      title: Text(
                        s.device,
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text(
                        '${_when(s.loggedInAt)} • '
                        '${s.current
                            ? context.l10n.thisDevice
                            : active
                            ? context.l10n.sessionActive
                            : s.status == 'expired'
                            ? context.l10n.sessionExpired
                            : context.l10n.loggedOut}',
                        style: TextStyle(
                          fontSize: 12,
                          color: s.current
                              ? AppColors.green
                              : AppColors.textGrey,
                        ),
                      ),
                      trailing: active && !s.current
                          ? TextButton(
                              onPressed: _busy
                                  ? null
                                  : () => _run(() async {
                                      await _api.revokeSession(s.id);
                                      return l10nNow.deviceLoggedOut;
                                    }),
                              style: TextButton.styleFrom(
                                foregroundColor: AppColors.red,
                              ),
                              child: Text(context.l10n.logOut),
                            )
                          : null,
                    );
                  },
                ),
              ),
            if (others > 0) ...[
              const SizedBox(height: 8),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: _busy
                      ? null
                      : () => _run(() async {
                          final n = await _api.revokeOtherSessions();
                          return l10nNow.loggedOutOthers('$n');
                        }),
                  icon: const Icon(Icons.logout),
                  label: Text(context.l10n.logOutAllOthers),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.red,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
