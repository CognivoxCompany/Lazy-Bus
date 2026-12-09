import 'api_client.dart';
import '../../l10n/l10n.dart';

/// Company contact details from admin Settings (`/settings/public`).
class SiteInfo {
  final String companyName;
  final String supportEmail;
  final String supportPhone;
  final int cancellationCutoffHours;
  const SiteInfo(
    this.companyName,
    this.supportEmail,
    this.supportPhone,
    this.cancellationCutoffHours,
  );
}

class Faq {
  final String question;
  final String answer;
  final String category;
  const Faq(this.question, this.answer, this.category);
}

/// A CMS page (privacy, terms, about, ...). Body is plain text.
class CmsPage {
  final String slug;
  final String title;
  final String body;
  final DateTime? updatedAt;
  const CmsPage(this.slug, this.title, this.body, this.updatedAt);
}

class SupportReply {
  final bool fromSupport;
  final String message;
  final DateTime? at;
  const SupportReply(this.fromSupport, this.message, this.at);
}

/// A customer's support request (Help & Support → My Requests).
class SupportRequest {
  final String id;
  final String ticketNo;
  final String category;
  final String subject;
  final String message;
  final String status; // open | in_progress | resolved | closed
  final String bookingNo;
  final List<SupportReply> replies;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  const SupportRequest(
    this.id,
    this.ticketNo,
    this.category,
    this.subject,
    this.message,
    this.status,
    this.bookingNo,
    this.replies,
    this.createdAt,
    this.updatedAt,
  );

  static const categoryKeys = [
    'booking',
    'payment',
    'refund',
    'cancellation',
    'bus_service',
    'account',
    'app',
    'other',
  ];

  /// Category name in the app's language.
  static String categoryName(String key) {
    final t = l10nNow;
    return switch (key) {
      'booking' => t.supportCatBooking,
      'payment' => t.supportCatPayment,
      'refund' => t.supportCatRefund,
      'cancellation' => t.supportCatCancellation,
      'bus_service' => t.supportCatBusService,
      'account' => t.supportCatAccount,
      'app' => t.supportCatApp,
      _ => t.supportCatOther,
    };
  }

  String get categoryLabel => categoryName(category);
  bool get closed => status == 'closed';
  String get statusLabel => switch (status) {
        'open' => l10nNow.statusOpen,
        'in_progress' => l10nNow.statusInProgress,
        'resolved' => l10nNow.statusResolved,
        'closed' => l10nNow.statusClosed,
        _ => status,
      };

  /// The support team wrote last: the customer has something new to read.
  bool get awaitingCustomer => replies.isNotEmpty && replies.last.fromSupport;

  factory SupportRequest.fromJson(Map<String, dynamic> j) {
    final b = j['booking'];
    return SupportRequest(
      '${j['_id'] ?? ''}',
      (j['ticketNo'] ?? '') as String,
      (j['category'] ?? 'other') as String,
      (j['subject'] ?? '') as String,
      (j['message'] ?? '') as String,
      (j['status'] ?? 'open') as String,
      b is Map ? '${b['bookingNo'] ?? ''}' : '',
      ((j['replies'] as List?) ?? const [])
          .map((r) => (r as Map).cast<String, dynamic>())
          .map((r) => SupportReply(
                r['fromSupport'] == true,
                (r['message'] ?? '') as String,
                DateTime.tryParse('${r['at'] ?? ''}')?.toLocal(),
              ))
          .toList(),
      DateTime.tryParse('${j['createdAt'] ?? ''}')?.toLocal(),
      DateTime.tryParse('${j['updatedAt'] ?? ''}')?.toLocal(),
    );
  }
}

class RequestPage {
  final List<SupportRequest> items;
  final int page;
  final int pages;
  const RequestPage(this.items, this.page, this.pages);
  bool get hasMore => page < pages;
}

/// Public content (contacts, FAQs, CMS pages) and the customer's support requests.
class ContentApi {
  ContentApi._();
  static final ContentApi instance = ContentApi._();
  final _api = ApiClient.instance;

  SiteInfo? _site;

  /// Cached after the first successful load.
  Future<SiteInfo> siteInfo({bool refresh = false}) async {
    if (_site != null && !refresh) return _site!;
    final data = await _api.get('/settings/public', auth: false);
    final s = (data['settings'] as Map?)?.cast<String, dynamic>() ?? data;
    return _site = SiteInfo(
      '${s['companyName'] ?? ''}',
      '${s['supportEmail'] ?? ''}',
      '${s['supportPhone'] ?? ''}',
      ((s['cancellationCutoffHours'] ?? 4) as num).toInt(),
    );
  }

  Future<List<Faq>> faqs() async {
    final data = await _api.get('/content/public', auth: false);
    return ((data['faqs'] as List?) ?? const [])
        .map((f) => (f as Map).cast<String, dynamic>())
        .map((f) => Faq(
              '${f['question'] ?? ''}',
              '${f['answer'] ?? ''}',
              '${f['category'] ?? ''}',
            ))
        .where((f) => f.question.isNotEmpty)
        .toList();
  }

  /// Null when the page is not published.
  Future<CmsPage?> page(String slug) async {
    try {
      final data = await _api.get('/content/pages/$slug', auth: false);
      final p = (data['page'] as Map).cast<String, dynamic>();
      return CmsPage(
        '${p['slug'] ?? slug}',
        '${p['title'] ?? ''}',
        '${p['body'] ?? ''}',
        DateTime.tryParse('${p['updatedAt'] ?? ''}')?.toLocal(),
      );
    } on ApiException catch (e) {
      if (e.status == 404) return null;
      rethrow;
    }
  }

  Future<RequestPage> requests({int page = 1}) async {
    final data = await _api.get('/customer/support-requests?page=$page&limit=20');
    final pg = (data['pagination'] as Map?)?.cast<String, dynamic>() ?? {};
    return RequestPage(
      ((data['items'] as List?) ?? const [])
          .map((r) => SupportRequest.fromJson((r as Map).cast<String, dynamic>()))
          .toList(),
      ((pg['page'] ?? 1) as num).toInt(),
      ((pg['pages'] ?? 1) as num).toInt(),
    );
  }

  Future<SupportRequest> request(String id) async {
    final data = await _api.get('/customer/support-requests/$id');
    return SupportRequest.fromJson((data['request'] as Map).cast<String, dynamic>());
  }

  Future<SupportRequest> createRequest({
    required String category,
    required String subject,
    required String message,
  }) async {
    final data = await _api.post('/customer/support-requests', {
      'category': category,
      'subject': subject.trim(),
      'message': message.trim(),
    });
    return SupportRequest.fromJson((data['request'] as Map).cast<String, dynamic>());
  }

  Future<SupportRequest> reply(String id, String message) async {
    final data = await _api.post('/customer/support-requests/$id/reply', {
      'message': message.trim(),
    });
    return SupportRequest.fromJson((data['request'] as Map).cast<String, dynamic>());
  }
}
