import 'api_client.dart';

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

  const SeatInfo(
    this.seatNo,
    this.row,
    this.col,
    this.sleeper,
    this.status,
    this.ladies,
  );

  bool get taken => status == 'booked' || status == 'held';

  factory SeatInfo.fromJson(Map<String, dynamic> j) => SeatInfo(
    '${j['seatNo'] ?? ''}',
    ((j['row'] ?? 1) as num).toInt(),
    ((j['col'] ?? 1) as num).toInt(),
    j['kind'] == 'sleeper',
    (j['status'] ?? 'available') as String,
    j['ladies'] == true,
  );
}

class SeatDeck {
  final String name; // lower | upper
  final int rows;
  final int cols;
  final int aisleAfter; // aisle after this column
  final List<SeatInfo> seats;
  const SeatDeck(this.name, this.rows, this.cols, this.aisleAfter, this.seats);

  String get label => name == 'upper' ? 'Upper Deck' : 'Lower Deck';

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
  final int price;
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
    this.myHold,
  );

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
  });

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
    );
  }
}

/// An offer the customer can apply on Booking Summary, from `GET /public/offers`.
class OfferInfo {
  final String code;
  final String title;
  final String text;
  const OfferInfo(this.code, this.title, this.text);
}

/// Signed-in booking calls: seat map, seat hold, fare quote.
class BookingApi {
  BookingApi._();
  static final BookingApi instance = BookingApi._();
  final _api = ApiClient.instance;

  String _trip(String scheduleId, String travelDate) => Uri(
    queryParameters: {'scheduleId': scheduleId, 'travelDate': travelDate},
  ).query;

  /// Sends the token (when signed in) so my own held seats come back as `mine`.
  Future<SeatMap> seatMap(String scheduleId, String travelDate) async {
    final q = Uri(queryParameters: {'date': travelDate}).query;
    final data = await _api.get('/public/trips/$scheduleId/seats?$q');
    return SeatMap.fromJson(data);
  }

  /// Holds the seats for ~10 minutes; returns when the hold ends.
  Future<DateTime?> holdSeats(
    String scheduleId,
    String travelDate,
    List<String> seats,
  ) async {
    final data = await _api.post('/customer/seat-holds', {
      'scheduleId': scheduleId,
      'travelDate': travelDate,
      'seats': seats,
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
  }) async {
    final data = await _api.post('/customer/bookings/quote', {
      'scheduleId': scheduleId,
      'travelDate': travelDate,
      'seats': seats,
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
      return OfferInfo(
        (m['code'] ?? '') as String,
        (m['title'] ?? '') as String,
        desc.isNotEmpty ? desc : (m['offerText'] ?? '') as String,
      );
    }).toList();
  }
}
