import 'package:flutter/material.dart';

import '../../../../core/network/content_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../widgets/support_widgets.dart';
import '../../../../l10n/l10n.dart';

/// Help & Support → My Requests: the customer's support tickets.
class MyRequestsScreen extends StatefulWidget {
  const MyRequestsScreen({super.key});

  @override
  State<MyRequestsScreen> createState() => _MyRequestsScreenState();
}

class _MyRequestsScreenState extends State<MyRequestsScreen> {
  List<SupportRequest>? _items;
  String? _error;
  int _page = 1;
  bool _hasMore = false;
  bool _loadingMore = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _error = null);
    try {
      final p = await ContentApi.instance.requests();
      if (!mounted) return;
      setState(() {
        _items = p.items;
        _page = p.page;
        _hasMore = p.hasMore;
      });
    } catch (e) {
      if (mounted) setState(() => _error = supportError(e));
    }
  }

  Future<void> _more() async {
    setState(() => _loadingMore = true);
    try {
      final p = await ContentApi.instance.requests(page: _page + 1);
      if (!mounted) return;
      setState(() {
        _items = [...?_items, ...p.items];
        _page = p.page;
        _hasMore = p.hasMore;
      });
    } catch (e) {
      if (mounted) supportToast(context, supportError(e));
    } finally {
      if (mounted) setState(() => _loadingMore = false);
    }
  }

  Future<void> _raise() async {
    final r = await showRaiseRequestDialog(context);
    if (r != null && mounted) setState(() => _items = [r, ...?_items]);
  }

  Future<void> _open(SupportRequest r) async {
    final updated = await Navigator.push<SupportRequest>(
      context,
      MaterialPageRoute(builder: (_) => RequestDetailScreen(request: r)),
    );
    if (updated != null && mounted) {
      setState(() => _items = [
            updated,
            ...?_items?.where((x) => x.id != updated.id),
          ]);
    }
  }

  @override
  Widget build(BuildContext context) {
    final list = _items;
    return HeaderScaffold(
      title: context.l10n.myRequests,
      subtitle: context.l10n.myRequestsSub,
      headerHeight: 180,
      bottomBar: Container(
        color: Colors.white,
        padding: EdgeInsets.fromLTRB(16, 10, 16, 12 + MediaQuery.of(context).padding.bottom),
        child: GradientButton.blue(
          label: context.l10n.raiseRequest,
          icon: Icons.add_circle_outline,
          height: 48,
          onTap: _raise,
        ),
      ),
      children: [
        if (_error != null)
          AppCard(
            child: Column(
              children: [
                const Icon(Icons.cloud_off_outlined, size: 40, color: AppColors.textGrey),
                const SizedBox(height: 8),
                Text(_error!, textAlign: TextAlign.center),
                TextButton.icon(
                  onPressed: _load,
                  icon: const Icon(Icons.refresh),
                  label: Text(context.l10n.tryAgain),
                ),
              ],
            ),
          )
        else if (list == null)
          const Padding(
            padding: EdgeInsets.all(40),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (list.isEmpty)
          AppCard(
            child: Column(
              children: [
                Icon(Icons.support_agent_rounded, size: 40, color: AppColors.textGrey),
                SizedBox(height: 8),
                Text(context.l10n.noRequestsYet,
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
                SizedBox(height: 4),
                Text(context.l10n.noRequestsSub,
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 12.5, color: AppColors.textGrey)),
              ],
            ),
          )
        else ...[
          for (final r in list) _tile(r),
          if (_hasMore)
            Center(
              child: TextButton(
                onPressed: _loadingMore ? null : _more,
                child: Text(_loadingMore ? context.l10n.loadingDots : context.l10n.loadMore),
              ),
            ),
        ],
      ],
    );
  }

  Widget _tile(SupportRequest r) {
    return AppCard(
      onTap: () => _open(r),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(r.ticketNo,
                  style: const TextStyle(
                      fontWeight: FontWeight.w800, fontSize: 12.5, color: AppColors.primaryDark)),
              const Spacer(),
              if (r.awaitingCustomer && !r.closed) ...[
                const Icon(Icons.mark_chat_unread_outlined, size: 16, color: AppColors.orange),
                const SizedBox(width: 6),
              ],
              RequestStatusChip(r),
            ],
          ),
          const SizedBox(height: 6),
          Text(r.subject,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
          const SizedBox(height: 4),
          Text(
            '${r.categoryLabel} • ${supportDateTime(r.updatedAt ?? r.createdAt)}'
            '${r.replies.isEmpty ? '' : ' • ${context.l10n.repliesCount(r.replies.length)}'}',
            style: const TextStyle(fontSize: 11.5, color: AppColors.textGrey),
          ),
        ],
      ),
    );
  }
}

/// One request with its conversation and a reply box.
class RequestDetailScreen extends StatefulWidget {
  final SupportRequest request;
  const RequestDetailScreen({super.key, required this.request});

  @override
  State<RequestDetailScreen> createState() => _RequestDetailScreenState();
}

class _RequestDetailScreenState extends State<RequestDetailScreen> {
  late SupportRequest _r = widget.request;
  final _ctrl = TextEditingController();
  bool _sending = false;
  bool _changed = false;

  @override
  void initState() {
    super.initState();
    _refresh();
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    try {
      final r = await ContentApi.instance.request(_r.id);
      if (mounted) setState(() => _r = r);
    } catch (_) {
      // The list copy is still shown; sending a reply reports any real problem.
    }
  }

  Future<void> _send() async {
    final text = _ctrl.text.trim();
    if (text.length < 2) {
      supportToast(context, context.l10n.writeMessageFirst);
      return;
    }
    setState(() => _sending = true);
    try {
      final r = await ContentApi.instance.reply(_r.id, text);
      if (!mounted) return;
      _ctrl.clear();
      FocusScope.of(context).unfocus();
      setState(() {
        _r = r;
        _changed = true;
      });
    } catch (e) {
      if (mounted) supportToast(context, supportError(e));
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final r = _r;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) Navigator.pop(context, _changed ? _r : null);
      },
      child: HeaderScaffold(
        title: r.ticketNo,
        subtitle: r.categoryLabel,
        headerHeight: 170,
        bottomBar: _bottomBar(context),
        children: [
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Text(r.subject,
                          style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15.5)),
                    ),
                    const SizedBox(width: 8),
                    RequestStatusChip(r),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  '${context.l10n.raisedOn(supportDateTime(r.createdAt))}'
                  '${r.bookingNo.isEmpty ? '' : ' • ${context.l10n.bookingNoValue(r.bookingNo)}'}',
                  style: const TextStyle(fontSize: 11.5, color: AppColors.textGrey),
                ),
              ],
            ),
          ),
          _bubble(false, r.message, r.createdAt),
          for (final m in r.replies) _bubble(m.fromSupport, m.message, m.at),
          if (r.replies.isEmpty)
            Padding(
              padding: EdgeInsets.only(top: 4),
              child: Text(context.l10n.supportWillReply,
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 12, color: AppColors.textGrey)),
            ),
        ],
      ),
    );
  }

  Widget _bubble(bool support, String text, DateTime? at) {
    return Align(
      alignment: support ? Alignment.centerLeft : Alignment.centerRight,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.8),
        child: Container(
          margin: const EdgeInsets.only(bottom: 10),
          padding: const EdgeInsets.fromLTRB(12, 9, 12, 8),
          decoration: BoxDecoration(
            color: support ? Colors.white : AppColors.tint,
            border: Border.all(color: AppColors.border),
            borderRadius: BorderRadius.only(
              topLeft: const Radius.circular(14),
              topRight: const Radius.circular(14),
              bottomLeft: Radius.circular(support ? 2 : 14),
              bottomRight: Radius.circular(support ? 14 : 2),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(support ? context.l10n.lazyBusSupport : context.l10n.you,
                  style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: support ? AppColors.green : AppColors.primary)),
              const SizedBox(height: 3),
              Text(text, style: const TextStyle(fontSize: 13.5, height: 1.4)),
              const SizedBox(height: 4),
              Text(supportDateTime(at),
                  style: const TextStyle(fontSize: 10, color: AppColors.textGrey)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _bottomBar(BuildContext context) {
    final media = MediaQuery.of(context);
    if (_r.closed) {
      return Container(
        color: Colors.white,
        padding: EdgeInsets.fromLTRB(16, 12, 16, 12 + media.padding.bottom),
        child: Text(context.l10n.requestClosed,
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 12.5, color: AppColors.textGrey)),
      );
    }
    return Padding(
      padding: EdgeInsets.only(bottom: media.viewInsets.bottom),
      child: Container(
        color: Colors.white,
        padding: EdgeInsets.fromLTRB(12, 8, 8, 8 + (media.viewInsets.bottom > 0 ? 0 : media.padding.bottom)),
        child: Row(
          children: [
            Expanded(
              child: TextField(
                controller: _ctrl,
                minLines: 1,
                maxLines: 4,
                maxLength: 2000,
                textCapitalization: TextCapitalization.sentences,
                decoration: InputDecoration(
                  hintText: context.l10n.writeReply,
                  counterText: '',
                  isDense: true,
                ),
              ),
            ),
            IconButton(
              onPressed: _sending ? null : _send,
              icon: _sending
                  ? const SizedBox(
                      width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                  : const Icon(Icons.send_rounded, color: AppColors.primary),
            ),
          ],
        ),
      ),
    );
  }
}
