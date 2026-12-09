import '../../l10n/l10n.dart';
import 'api_client.dart';

/// One row of the money ledger: a payment for a booking, or a refund of it.
class PaymentEntry {
  final String id;
  final String kind; // payment | refund
  final double amount;
  final String method; // upi | card | netbanking | wallet | cash
  final String reference; // Razorpay payment / refund id
  final String status; // success | failed
  final DateTime? createdAt;
  final String bookingId;
  final String bookingNo;
  final String pnr;
  final String fromCity;
  final String toCity;
  final String travelDate;

  const PaymentEntry({
    required this.id,
    required this.kind,
    required this.amount,
    required this.method,
    required this.reference,
    required this.status,
    required this.createdAt,
    required this.bookingId,
    required this.bookingNo,
    required this.pnr,
    required this.fromCity,
    required this.toCity,
    required this.travelDate,
  });

  bool get isRefund => kind == 'refund';
  bool get failed => status == 'failed';

  String get methodLabel => switch (method) {
    'upi' => 'UPI',
    'card' => l10nNow.pmMethodCard,
    'netbanking' => l10nNow.pmNetBanking,
    'wallet' => l10nNow.pmMethodWallet,
    'cash' => l10nNow.pmMethodCash,
    _ => method.isEmpty ? l10nNow.pmMethodOnline : method,
  };

  /// "Patna → Ranchi"
  String get route =>
      fromCity.isEmpty ? l10nNow.pmBookingNo(bookingNo) : '$fromCity → $toCity';

  factory PaymentEntry.fromJson(Map<String, dynamic> j) {
    final b = (j['booking'] as Map?)?.cast<String, dynamic>() ?? const {};
    return PaymentEntry(
      id: '${j['_id'] ?? ''}',
      kind: (j['kind'] ?? 'payment') as String,
      amount: ((j['amount'] ?? 0) as num).toDouble(),
      method: (j['method'] ?? '') as String,
      reference: (j['reference'] ?? '') as String,
      status: (j['status'] ?? 'success') as String,
      createdAt: DateTime.tryParse('${j['createdAt'] ?? ''}')?.toLocal(),
      bookingId: '${b['_id'] ?? ''}',
      bookingNo: '${b['bookingNo'] ?? ''}',
      pnr: '${b['pnr'] ?? ''}',
      fromCity: '${b['fromCity'] ?? ''}',
      toCity: '${b['toCity'] ?? ''}',
      travelDate: '${b['travelDate'] ?? ''}',
    );
  }
}

class PaymentPage {
  final List<PaymentEntry> items;
  final int page;
  final int pages;
  final double totalPaid;
  final double totalRefunded;
  const PaymentPage(
    this.items,
    this.page,
    this.pages,
    this.totalPaid,
    this.totalRefunded,
  );
  bool get hasMore => page < pages;
}

/// Payment history: `/customer/payments`.
class PaymentsApi {
  PaymentsApi._();
  static final PaymentsApi instance = PaymentsApi._();
  final _api = ApiClient.instance;

  /// kind: '' (all) | payment | refund
  Future<PaymentPage> list({String kind = '', int page = 1}) async {
    final q = Uri(
      queryParameters: {
        'page': '$page',
        'limit': '20',
        if (kind.isNotEmpty) 'kind': kind,
      },
    ).query;
    final data = await _api.get('/customer/payments?$q');
    final p = (data['pagination'] as Map?) ?? const {};
    final s = (data['summary'] as Map?) ?? const {};
    return PaymentPage(
      ((data['items'] as List?) ?? const [])
          .map((e) => PaymentEntry.fromJson((e as Map).cast<String, dynamic>()))
          .toList(),
      ((p['page'] ?? page) as num).toInt(),
      ((p['pages'] ?? 1) as num).toInt(),
      ((s['totalPaid'] ?? 0) as num).toDouble(),
      ((s['totalRefunded'] ?? 0) as num).toDouble(),
    );
  }
}
