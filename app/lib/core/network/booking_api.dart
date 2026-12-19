import '../../shared/models/models.dart';
import 'api_client.dart';
import '../../l10n/l10n.dart';

/// One seat on the coach map, from `GET /public/trips/:id/seats`.
class SeatInfo {
  final String seatNo;
  final int row;
  final int col;
  final bool sleeper;

  /// available | booked | held (someone else is paying) | mine (my hold)
  final String status;

  /// Booked by a woman.
  final bool ladies;

  /// Fare of this seat (a sleeper berth can cost more than a seat).
  final int price;

  const SeatInfo(
    this.seatNo,
    this.row,
    this.col,
    this.sleeper,
    this.status,
    this.ladies, [
    this.price = 0,
  ]);

  bool get taken => status == 'booked' || status == 'held';

  factory SeatInfo.fromJson(Map<String, dynamic> j) => SeatInfo(
    '${j['seatNo'] ?? ''}',
    ((j['row'] ?? 1) as num).toInt(),
    ((j['col'] ?? 1) as num).toInt(),
    j['kind'] == 'sleeper',
    (j['status'] ?? 'available') as String,
    j['ladies'] == true,
    ((j['price'] ?? 0) as num).round(),
  );
}

class SeatDeck {
  final String name; // lower | upper
  final int rows;
  final int cols;
  final int aisleAfter; // aisle after this column
  final List<SeatInfo> seats;
  const SeatDeck(this.name, this.rows, this.cols, this.aisleAfter, this.seats);

  String get label => name == 'upper' ? l10nNow.upperDeck : l10nNow.lowerDeck;

  SeatInfo? at(int row, int col) {
    for (final s in seats) {
      if (s.row == row && s.col == col) return s;
    }
    return null;
  }

  factory SeatDeck.fromJson(Map<String, dynamic> j) => SeatDeck(
    (j['name'] ?? 'lower') as String,
    ((j['rows'] ?? 0) as num).toInt(),
    ((j['cols'] ?? 4) as num).toInt(),
    ((j['aisleAfter'] ?? 2) as num).toInt(),
    ((j['seats'] as List?) ?? const [])
        .map((s) => SeatInfo.fromJson((s as Map).cast<String, dynamic>()))
        .toList(),
  );
}

class SeatMap {
  final List<SeatDeck> decks;
  final int price; // per seat

  /// Per sleeper berth on a Seater + Sleeper bus, else null.
  final int? sleeperPrice;
  final int seatsLeft;
  final int maxSeatsPerBooking;
  final int convenienceFee;
  final List<String> myHold;
  const SeatMap(
    this.decks,
    this.price,
    this.seatsLeft,
    this.maxSeatsPerBooking,
    this.convenienceFee,
    this.myHold, [
    this.sleeperPrice,
  ]);

  /// Fare of one seat label (falls back to the seat fare).
  int priceOf(String seatNo) {
    for (final d in decks) {
      for (final s in d.seats) {
        if (s.seatNo == seatNo && s.price > 0) return s.price;
      }
    }
    return price;
  }

  factory SeatMap.fromJson(Map<String, dynamic> j) {
    final pricing = (j['pricing'] as Map?)?.cast<String, dynamic>() ?? {};
    final hold = (j['myHold'] as Map?)?.cast<String, dynamic>();
    return SeatMap(
      ((j['decks'] as List?) ?? const [])
          .map((d) => SeatDeck.fromJson((d as Map).cast<String, dynamic>()))
          .toList(),
      ((j['price'] ?? 0) as num).round(),
      ((j['seatsLeft'] ?? 0) as num).toInt(),
      ((j['maxSeatsPerBooking'] ?? 6) as num).toInt(),
      ((pricing['convenienceFee'] ?? 0) as num).round(),
      ((hold?['seats'] as List?) ?? const []).map((s) => '$s').toList(),
      (j['sleeperPrice'] as num?)?.round(),
    );
  }
}

/// Server-calculated fare, from `POST /customer/bookings/quote`.
class FareQuote {
  final int seatFare;
  final int seatTotal;
  final double discount;
  final double convenienceFee;
  final double gstRate;
  final double gst;
  final double total;
  final String couponCode;
  final String couponTitle;
  const FareQuote({
    required this.seatFare,
    required this.seatTotal,
    required this.discount,
    required this.convenienceFee,
    required this.gstRate,
    required this.gst,
    required this.total,
    this.couponCode = '',
    this.couponTitle = '',
    this.sleeperFare,
  });

  /// Seater + Sleeper buses: fare of one berth ("U1", "U2"…), else null.
  final int? sleeperFare;

  /// Fare of one seat label.
  int fareOf(String seatNo) =>
      sleeperFare != null && RegExp(r'^U\d+$').hasMatch(seatNo)
      ? sleeperFare!
      : seatFare;

  factory FareQuote.fromJson(Map<String, dynamic> j) {
    final f = (j['fare'] as Map?)?.cast<String, dynamic>() ?? {};
    final c = (j['coupon'] as Map?)?.cast<String, dynamic>();
    double n(String k) => ((f[k] ?? 0) as num).toDouble();
    return FareQuote(
      seatFare: n('seatFare').round(),
      seatTotal: n('seatTotal').round(),
      discount: n('discount'),
      convenienceFee: n('convenienceFee'),
      gstRate: n('gstRate'),
      gst: n('gst'),
      total: n('total'),
      couponCode: (c?['code'] ?? '') as String,
      couponTitle: (c?['title'] ?? '') as String,
      sleeperFare: (f['sleeperFare'] as num?)?.round(),
    );
  }
}

/// An offer the customer can apply on Booking Summary, from `GET /public/offers`.
class OfferInfo {
  final String code;
  final String title;
  final String text;
  final String offerText; // "10% OFF up to ₹150"
  final int minBookingAmount;
  final String validTo; // YYYY-MM-DD or ''
  final bool newUsersOnly;
  const OfferInfo(
    this.code,
    this.title,
    this.text, {
    this.offerText = '',
    this.minBookingAmount = 0,
    this.validTo = '',
    this.newUsersOnly = false,
  });
}

/// One page of My Bookings with the tab counts.
class BookingPage {
  final List<Booking> items;
  final Map<String, int> counts; // all, upcoming, completed, cancelled
  final double totalSpent;
  final int page;
  final int pages;
  const BookingPage(
    this.items,
    this.counts,
    this.totalSpent,
    this.page,
    this.pages,
  );

  bool get hasMore => page < pages;
}

/// A checkout: seats reserved while the customer pays (about 15 minutes).
class CheckoutInfo {
  final String id;
  final DateTime? expiresAt;
  final double total;

  /// Everything Razorpay Checkout needs (keyId, orderId, amount in paise...).
  final Map<String, dynamic> payment;
  const CheckoutInfo(this.id, this.expiresAt, this.total, this.payment);

  bool get open =>
      expiresAt == null ||
      expiresAt!.isAfter(DateTime.now().add(const Duration(seconds: 30)));

  factory CheckoutInfo.fromJson(Map<String, dynamic> j) {
    final c = (j['checkout'] as Map?)?.cast<String, dynamic>() ?? {};
    final fare = (c['fare'] as Map?)?.cast<String, dynamic>() ?? {};
    return CheckoutInfo(
      '${c['_id'] ?? ''}',
      DateTime.tryParse('${c['expiresAt'] ?? ''}')?.toLocal(),
      ((fare['total'] ?? 0) as num).toDouble(),
      (j['payment'] as Map?)?.cast<String, dynamic>() ?? {},
    );
  }
}

/// Signed-in booking calls: seat map, seat hold, fare quote, checkout.
class BookingApi {
  BookingApi._();
  static final BookingApi instance = BookingApi._();
  final _api = ApiClient.instance;

  String _trip(String scheduleId, String travelDate) =>
      Uri(queryParameters: {'scheduleId': scheduleId, 'travelDate': travelDate})
          .query;

  /// Sends the token (when signed in) so my own held seats come back as `mine`.
  /// [boarding] / [dropping]: the customer's stops, so seat prices are for that part of the route.
  Future<SeatMap> seatMap(
    String scheduleId,
    String travelDate, {
    String boarding = '',
    String dropping = '',
  }) async {
    final q = Uri(
      queryParameters: {
        'date': travelDate,
        if (boarding.isNotEmpty) 'boarding': boarding,
        if (dropping.isNotEmpty) 'dropping': dropping,
      },
    ).query;
    final data = await _api.get('/public/trips/$scheduleId/seats?$q');
    return SeatMap.fromJson(data);
  }

  /// Holds the seats for ~10 minutes; returns when the hold ends.
  Future<DateTime?> holdSeats(
    String scheduleId,
    String travelDate,
    List<String> seats, {
    String boarding = '',
    String dropping = '',
  }) async {
    // Seats are held only on the customer's part of the route.
    final data = await _api.post('/customer/seat-holds', {
      'scheduleId': scheduleId,
      'travelDate': travelDate,
      'seats': seats,
      if (boarding.isNotEmpty) 'boardingPoint': boarding,
      if (dropping.isNotEmpty) 'droppingPoint': dropping,
    });
    final hold = (data['hold'] as Map?)?.cast<String, dynamic>() ?? {};
    return DateTime.tryParse('${hold['expiresAt'] ?? ''}')?.toLocal();
  }

  Future<void> releaseHold(String scheduleId, String travelDate) =>
      _api.delete('/customer/seat-holds?${_trip(scheduleId, travelDate)}');

  Future<FareQuote> quote({
    required String scheduleId,
    required String travelDate,
    required List<String> seats,
    String couponCode = '',
    String phone = '',
    String boardingPoint = '',
    String droppingPoint = '',
  }) async {
    final data = await _api.post('/customer/bookings/quote', {
      'scheduleId': scheduleId,
      'travelDate': travelDate,
      'seats': seats,
      if (boardingPoint.isNotEmpty) 'boardingPoint': boardingPoint,
      if (droppingPoint.isNotEmpty) 'droppingPoint': droppingPoint,
      if (couponCode.isNotEmpty) 'couponCode': couponCode,
      if (phone.isNotEmpty) 'phone': phone,
    });
    return FareQuote.fromJson(data);
  }

  Future<List<OfferInfo>> offers() async {
    final data = await _api.get('/public/offers', auth: false);
    return ((data['items'] as List?) ?? const []).map((o) {
      final m = (o as Map).cast<String, dynamic>();
      final desc = (m['description'] ?? '') as String;
      final validTo = '${m['validTo'] ?? ''}';
      return OfferInfo(
        (m['code'] ?? '') as String,
        (m['title'] ?? '') as String,
        desc.isNotEmpty ? desc : (m['offerText'] ?? '') as String,
        offerText: (m['offerText'] ?? '') as String,
        minBookingAmount: ((m['minBookingAmount'] ?? 0) as num).round(),
        validTo: validTo.length >= 10 ? validTo.substring(0, 10) : '',
        newUsersOnly: m['newUsersOnly'] == true,
      );
    }).toList();
  }

  /// Reserves the held seats and opens a Razorpay order.
  /// method: upi | card | netbanking | wallet
  Future<CheckoutInfo> checkout(BookingDraft d, String method) async {
    final bus = d.bus!;
    final data = await _api.post('/customer/checkouts', {
      'scheduleId': bus.scheduleId,
      'travelDate': bus.travelDate,
      'passengers': [
        for (var i = 0; i < d.passengers.length; i++)
          {
            'name': d.passengers[i].name,
            'age': d.passengers[i].age,
            'gender': d.passengers[i].gender.toLowerCase(),
            'seatNo': d.seats[i],
          },
      ],
      'contact': {
        'name': d.passengers.isEmpty ? '' : d.passengers.first.name,
        'phone': d.mobile,
        if (d.email.isNotEmpty) 'email': d.email,
      },
      if (d.boardingPoint != null) 'boardingPoint': d.boardingPoint!.name,
      if (d.droppingPoint != null) 'droppingPoint': d.droppingPoint!.name,
      if (d.couponCode.isNotEmpty) 'couponCode': d.couponCode,
      'paymentMethod': method,
      'whatsappUpdates': d.whatsappUpdates,
    });
    return CheckoutInfo.fromJson(data);
  }

  /// Checks Razorpay's signature on the server and confirms the booking.
  Future<Booking> verifyPayment(
    String checkoutId, {
    required String orderId,
    required String paymentId,
    required String signature,
  }) async {
    final data = await _api.post(
      '/customer/checkouts/$checkoutId/verify-payment',
      {
        'razorpay_order_id': orderId,
        'razorpay_payment_id': paymentId,
        'razorpay_signature': signature,
      },
    );
    return Booking.fromApi((data['booking'] as Map).cast<String, dynamic>());
  }

  /// Status of a checkout: pending | paid | expired | abandoned | refund_due.
  Future<String> checkoutStatus(String checkoutId) async {
    final data = await _api.get('/customer/checkouts/$checkoutId');
    final c = (data['checkout'] as Map?)?.cast<String, dynamic>() ?? {};
    return (c['status'] ?? '') as String;
  }

  /// The customer left the payment: frees the seats.
  Future<void> abandon(String checkoutId) =>
      _api.post('/customer/checkouts/$checkoutId/abandon');

  Future<Booking> booking(String id) async {
    final data = await _api.get('/customer/bookings/$id');
    return Booking.fromApi((data['booking'] as Map).cast<String, dynamic>());
  }

  /// view: all | upcoming | completed | cancelled
  Future<BookingPage> bookings({
    String view = 'all',
    String search = '',
    String sort = '',
    int page = 1,
  }) async {
    final q = Uri(
      queryParameters: {
        'view': view,
        'page': '$page',
        'limit': '20',
        if (search.trim().isNotEmpty) 'search': search.trim(),
        if (sort.isNotEmpty) 'sort': sort,
      },
    ).query;
    final data = await _api.get('/customer/bookings?$q');
    final counts = (data['counts'] as Map?)?.cast<String, dynamic>() ?? {};
    final pg = (data['pagination'] as Map?)?.cast<String, dynamic>() ?? {};
    return BookingPage(
      ((data['items'] as List?) ?? const [])
          .map((b) => Booking.fromCard((b as Map).cast<String, dynamic>()))
          .toList(),
      counts.map((k, v) => MapEntry(k, (v as num).toInt())),
      ((data['totalSpent'] ?? 0) as num).toDouble(),
      ((pg['page'] ?? 1) as num).toInt(),
      ((pg['pages'] ?? 1) as num).toInt(),
    );
  }

  /// Sends a cancel request (an admin approves it, then the money is
  /// refunded); returns the refund the customer will get if approved.
  /// Cancels the ticket, or only [seats] of it. `done` = cancelled at once
  /// (auto-approve on), else a request waits for the admin.
  Future<({double refund, bool done})> cancel(
    String id, {
    String reason = '',
    List<String> seats = const [],
  }) async {
    final data = await _api.post('/customer/bookings/$id/cancel', {
      if (reason.trim().isNotEmpty) 'reason': reason.trim(),
      if (seats.isNotEmpty) 'seats': seats,
    });
    return (
      refund: ((data['refundEstimate'] ?? data['refundAmount'] ?? 0) as num)
          .toDouble(),
      done: data['cancelled'] == true,
    );
  }

  /// Takes back an open cancel request; the ticket stays confirmed.
  Future<void> withdrawCancel(String id) =>
      _api.delete('/customer/bookings/$id/cancel-request');
}
