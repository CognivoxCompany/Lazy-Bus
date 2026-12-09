import 'dart:async';

import 'package:flutter/material.dart';

import '../../../../core/network/content_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../widgets/support_widgets.dart';

/// Help & Support → Live Chat. A chat is a support request named "Live chat": the
/// first message opens it, later ones are replies, and the support team answers from
/// the admin panel's Support page. New replies are fetched every few seconds while
/// this screen is open (and arrive as a push notification otherwise).
class LiveChatScreen extends StatefulWidget {
  const LiveChatScreen({super.key});

  static const subject = 'Live chat';

  @override
  State<LiveChatScreen> createState() => _LiveChatScreenState();
}

class _LiveChatScreenState extends State<LiveChatScreen> {
  final _api = ContentApi.instance;
  final _ctrl = TextEditingController();
  final _endKey = GlobalKey();
  SupportRequest? _chat;
  bool _loading = true;
  bool _sending = false;
  String? _error;
  Timer? _poll;
  int _seen = 0; // messages shown, to scroll only when something new arrives

  @override
  void initState() {
    super.initState();
    _start();
  }

  @override
  void dispose() {
    _poll?.cancel();
    _ctrl.dispose();
    super.dispose();
  }

  /// Picks up the latest chat that is not closed, so the conversation carries on.
  Future<void> _start() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final page = await _api.requests();
      final open = page.items.where(
        (r) => r.subject == LiveChatScreen.subject && !r.closed,
      );
      if (!mounted) return;
      setState(() => _chat = open.isEmpty ? null : open.first);
      _watch();
    } catch (e) {
      if (mounted) setState(() => _error = supportError(e));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
    _scrollToEnd();
  }

  void _watch() {
    _poll?.cancel();
    if (_chat == null) return;
    _poll = Timer.periodic(const Duration(seconds: 6), (_) => _refresh());
  }

  Future<void> _refresh() async {
    final c = _chat;
    if (c == null) return;
    try {
      final r = await _api.request(c.id);
      if (mounted) setState(() => _chat = r);
      if (r.closed) _poll?.cancel();
      _scrollToEnd();
    } catch (_) {
      // Network blip: try again on the next tick.
    }
  }

  int get _count => _chat == null ? 0 : 1 + _chat!.replies.length;

  void _scrollToEnd() {
    if (_count == _seen) return;
    _seen = _count;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final ctx = _endKey.currentContext;
      if (ctx != null) {
        Scrollable.ensureVisible(
          ctx,
          duration: const Duration(milliseconds: 250),
          alignment: 1,
        );
      }
    });
  }

  Future<void> _send() async {
    final text = _ctrl.text.trim();
    if (text.length < 2) {
      supportToast(context, 'Write a message first.');
      return;
    }
    setState(() => _sending = true);
    try {
      final c = _chat;
      final r = c == null || c.closed
          ? await _api.createRequest(
              category: 'other',
              subject: LiveChatScreen.subject,
              message: text,
            )
          : await _api.reply(c.id, text);
      if (!mounted) return;
      _ctrl.clear();
      setState(() => _chat = r);
      _watch();
      _scrollToEnd();
    } catch (e) {
      if (mounted) supportToast(context, supportError(e));
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  void _newChat() {
    _poll?.cancel();
    setState(() {
      _chat = null;
      _seen = 0;
    });
  }

  @override
  Widget build(BuildContext context) {
    final c = _chat;
    return HeaderScaffold(
      title: 'Live Chat',
      subtitle: c == null
          ? 'Ask us anything about your trip'
          : 'Chat ${c.ticketNo} • ${_statusText(c)}',
      headerHeight: 170,
      bottomBar: _bottomBar(context),
      children: [
        if (_loading)
          const Padding(
            padding: EdgeInsets.all(40),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (_error != null)
          AppCard(
            child: Column(
              children: [
                Icon(
                  Icons.cloud_off_outlined,
                  size: 40,
                  color: AppColors.textGrey,
                ),
                const SizedBox(height: 8),
                Text(_error!, textAlign: TextAlign.center),
                TextButton.icon(
                  onPressed: _start,
                  icon: const Icon(Icons.refresh),
                  label: const Text('Try again'),
                ),
              ],
            ),
          )
        else ...[
          _bubble(
            true,
            'Hi! 👋 This is LazyBus Support. Tell us how we can help — '
            'booking, payment, refund or your trip. Our team will reply here as soon as possible.',
            null,
          ),
          if (c != null) ...[
            _bubble(false, c.message, c.createdAt),
            for (final m in c.replies) _bubble(m.fromSupport, m.message, m.at),
            if (c.replies.every((m) => !m.fromSupport))
              Padding(
                padding: EdgeInsets.only(top: 2, bottom: 8),
                child: Text(
                  'Waiting for our team… You will also get a notification when we reply.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 12, color: AppColors.textGrey),
                ),
              ),
            if (c.closed)
              Center(
                child: TextButton.icon(
                  onPressed: _newChat,
                  icon: const Icon(Icons.add_comment_outlined),
                  label: const Text('Start a new chat'),
                ),
              ),
          ],
        ],
        SizedBox(key: _endKey, height: 4),
      ],
    );
  }

  static String _statusText(SupportRequest c) => switch (c.status) {
    'resolved' => 'Resolved',
    'closed' => 'Closed',
    'in_progress' => 'Support is replying',
    _ => 'Waiting for support',
  };

  Widget _bubble(bool support, String text, DateTime? at) {
    return Align(
      alignment: support ? Alignment.centerLeft : Alignment.centerRight,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: MediaQuery.of(context).size.width * 0.8,
        ),
        child: Container(
          margin: const EdgeInsets.only(bottom: 10),
          padding: const EdgeInsets.fromLTRB(12, 9, 12, 8),
          decoration: BoxDecoration(
            color: support ? AppColors.surface : AppColors.tint,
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
              Text(
                support ? 'LazyBus Support' : 'You',
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  color: support ? AppColors.green : AppColors.primary,
                ),
              ),
              const SizedBox(height: 3),
              Text(text, style: const TextStyle(fontSize: 13.5, height: 1.4)),
              if (at != null) ...[
                const SizedBox(height: 4),
                Text(
                  supportDateTime(at),
                  style: TextStyle(
                    fontSize: 10,
                    color: AppColors.textGrey,
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _bottomBar(BuildContext context) {
    final media = MediaQuery.of(context);
    final closed = _chat?.closed == true;
    return Padding(
      padding: EdgeInsets.only(bottom: media.viewInsets.bottom),
      child: Container(
        color: AppColors.surface,
        padding: EdgeInsets.fromLTRB(
          12,
          8,
          8,
          8 + (media.viewInsets.bottom > 0 ? 0 : media.padding.bottom),
        ),
        child: Row(
          children: [
            Expanded(
              child: TextField(
                controller: _ctrl,
                enabled: !_loading && _error == null,
                minLines: 1,
                maxLines: 4,
                maxLength: 2000,
                textCapitalization: TextCapitalization.sentences,
                decoration: InputDecoration(
                  hintText: closed
                      ? 'Type to start a new chat…'
                      : 'Type a message…',
                  counterText: '',
                  isDense: true,
                ),
              ),
            ),
            IconButton(
              onPressed: _sending || _loading ? null : _send,
              icon: _sending
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.send_rounded, color: AppColors.primary),
            ),
          ],
        ),
      ),
    );
  }
}
