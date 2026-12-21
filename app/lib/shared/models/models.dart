import 'package:flutter/material.dart';

import '../../core/network/booking_api.dart';
import '../../l10n/l10n.dart';

class Bus {
  final String id;
  final String operator;
  final String type;
  final double rating;
  final String ratingCount;
  final String depTime;
  final String depPlace;
  final String arrTime;
  final String arrPlace;
  final String duration;
  final bool nextDay;
  final int price;

  /// Seater + Sleeper buses: fare of one sleeper berth (null otherwise).
  final int? sleeperPrice;
  final int seatsLeft;
  final List<String> amenities;
  final bool isAc;
  final bool isSleeper;
  final bool isMixed; // seats below, sleeper berths above
  final bool popular;
  final bool fillingFast;
  final Color color;

  // Live data (empty for the old dummy buses).
  final String scheduleId;
  final String travelDate; // YYYY-MM-DD
  final String busName;
  final String imageUrl;
  final String description;
  final bool hasRating; // false = no reviews yet
  final List<StopPoint> boardingPoints;
  final List<StopPoint> droppingPoints;

  /// Seat / berth fare per stop pair, key "from-to" (route stop indexes); from trip details.
  final Map<String, ({int seat, int? sleeper})> fares;
  final int cancellationCutoffHours;
  final int maxSeatsPerBooking;

  const Bus({
    required this.id,
    required this.operator,
    required this.type,
    required this.rating,
    required this.ratingCount,
    required this.depTime,
    required this.depPlace,
    required this.arrTime,
    required this.arrPlace,
    required this.duration,
    this.nextDay = true,
    required this.price,
    this.sleeperPrice,
    required this.seatsLeft,
    required this.amenities,
    required this.isAc,
    required this.isSleeper,
    this.isMixed = false,
    this.popular = false,
    this.fillingFast = false,
    required this.color,
    this.scheduleId = '',
    this.travelDate = '',
    this.busName = '',
    this.imageUrl = '',
    this.description = '',
    this.hasRating = true,
    this.boardingPoints = const [],
    this.droppingPoints = const [],
    this.fares = const {},
    this.cancellationCutoffHours = 4,
    this.maxSeatsPerBooking = 6,
  });

  bool get hasPoints => boardingPoints.isNotEmpty && droppingPoints.isNotEmpty;

  /// From `GET /public/trips` (list) or `GET /public/trips/:id` (details).
  factory Bus.fromTrip(Map<String, dynamic> j) {
    final bus = (j['bus'] as Map?)?.cast<String, dynamic>() ?? {};
    final op = (j['operator'] as Map?)?.cast<String, dynamic>() ?? {};
    final type = (bus['type'] ?? '') as String;
    final rating = j['rating'];
    final count = (j['ratingCount'] ?? 0) as num;
    final points = (j['points'] as Map?)?.cast<String, dynamic>() ?? {};
    final policies = (j['policies'] as Map?)?.cast<String, dynamic>() ?? {};
    final images = (bus['images'] as List?)?.cast<String>() ?? const [];
    List<StopPoint> stops(String key) => ((points[key] as List?) ?? const [])
        .map((p) => StopPoint.fromJson((p as Map).cast<String, dynamic>()))
        .toList();
    return Bus(
      id: (bus['_id'] ?? '') as String,
      scheduleId: (j['scheduleId'] ?? '') as String,
      travelDate: (j['travelDate'] ?? '') as String,
      operator: (op['name'] ?? '') as String,
      busName: (bus['name'] ?? '') as String,
      type: type,
      rating: rating is num ? rating.toDouble() : 0,
      hasRating: rating is num && count > 0,
      ratingCount: compactCount(count.toInt()),
      depTime: time12(j['departureTime'] as String? ?? ''),
      depPlace: (j['boardingPoint'] ?? '') as String,
      arrTime: time12(j['arrivalTime'] as String? ?? ''),
      arrPlace: (j['droppingPoint'] ?? '') as String,
      duration: durationText(((j['durationMinutes'] ?? 0) as num).toInt()),
      nextDay: ((j['arrivalDayOffset'] ?? 0) as num) > 0,
      price: ((j['price'] ?? 0) as num).round(),
      sleeperPrice: (j['sleeperPrice'] as num?)?.round(),
      seatsLeft: ((j['seatsLeft'] ?? 0) as num).toInt(),
      amenities: (bus['amenities'] as List?)?.cast<String>() ?? const [],
      isAc: j['isAc'] == true,
      isSleeper: j['isSleeper'] == true,
      isMixed: j['isMixed'] == true,
      popular: j['popular'] == true,
      fillingFast: j['fillingFast'] == true,
      color: busTypeColor(type),
      imageUrl: images.isNotEmpty
          ? images.first
          : (bus['imageUrl'] ?? '') as String,
      description: (bus['description'] ?? '') as String,
      boardingPoints: stops('boarding'),
      droppingPoints: stops('dropping'),
      fares: {
        for (final f in (j['fares'] as List?) ?? const [])
          if (f is Map)
            '${f['from']}-${f['to']}': (
              seat: ((f['seat'] ?? 0) as num).round(),
              sleeper: (f['sleeper'] as num?)?.round(),
            ),
      },
      cancellationCutoffHours:
          ((policies['cancellationCutoffHours'] ?? 4) as num).toInt(),
      maxSeatsPerBooking: ((policies['maxSeatsPerBooking'] ?? 6) as num)
          .toInt(),
    );
  }
}

/// "17:00" -> "05:00 PM"
String time12(String hhmm) {
  final parts = hhmm.split(':');
  if (parts.length != 2) return hhmm;
  final h = int.tryParse(parts[0]) ?? 0;
  final period = h >= 12 ? 'PM' : 'AM';
  final h12 = h % 12 == 0 ? 12 : h % 12;
  return '${h12.toString().padLeft(2, '0')}:${parts[1]} $period';
}

/// 420 -> "7h 00m"
String durationText(int minutes) =>
    '${minutes ~/ 60}h ${(minutes % 60).toString().padLeft(2, '0')}m';

/// 2872 -> "2.9K"
String compactCount(int n) =>
    n >= 1000 ? '${(n / 1000).toStringAsFixed(1).replaceAll('.0', '')}K' : '$n';

/// Same colour per bus type, so cards look consistent.
Color busTypeColor(String type) {
  switch (type) {
    case 'AC Sleeper':
      return const Color(0xFF2A5BD7);
    case 'AC Seater':
      return const Color(0xFF1E88E5);
    case 'AC Semi Sleeper':
      return const Color(0xFF00897B);
    case 'AC Premium':
      return const Color(0xFF6A1B9A);
    case 'Non-AC Sleeper':
      return const Color(0xFFE38B2C);
    case 'Non-AC Seater':
      return const Color(0xFFF2B705);
    default:
      return const Color(0xFF5B8DEF);
  }
}

/// "YYYY-MM-DD" for the API.
String apiDate(DateTime d) =>
    '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

class StopPoint {
  final String name;
  final String address; // city for live stops
  final String time; // "05:00 PM"
  final int dayOffset; // 1 = next day

  /// Place of the stop on the route (-1 when unknown): you get off after you board.
  final int index;

  /// Where exactly to stand, pickup phone and Google Maps link (set by the operator; may be empty).
  final String landmark;
  final String phone;
  final String mapUrl;

  /// The bus waits here: it reaches at [arriveTime] and leaves at [time] (boarding). Empty = no halt.
  final String arriveTime;
  const StopPoint(
    this.name,
    this.address,
    this.time, [
    this.dayOffset = 0,
    this.index = -1,
  ]) : landmark = '',
       phone = '',
       mapUrl = '',
       arriveTime = '';

  const StopPoint.full(
    this.name,
    this.address,
    this.time,
    this.dayOffset,
    this.index,
    this.landmark,
    this.phone,
    this.mapUrl, [
    this.arriveTime = '',
  ]);

  factory StopPoint.fromJson(Map<String, dynamic> j) => StopPoint.full(
    (j['name'] ?? '') as String,
    (j['city'] ?? '') as String,
    time12((j['time'] ?? '') as String),
    ((j['dayOffset'] ?? 0) as num).toInt(),
    ((j['index'] ?? -1) as num).toInt(),
    (j['address'] ?? '') as String,
    (j['phone'] ?? '') as String,
    (j['mapUrl'] ?? '') as String,
    '${j['arriveTime'] ?? ''}'.isEmpty ? '' : time12('${j['arriveTime']}'),
  );

  /// Is [other] later on the route than this stop?
  bool isBefore(StopPoint other) => index >= 0 && other.index >= 0
      ? other.index > index
      : other.sortKey > sortKey;

  /// "05:00 PM" or "02:00 AM (+1 Day)"
  String get timeLabel =>
      dayOffset > 0 ? l10nNow.plusDays(time, '$dayOffset') : time;

  /// Minutes since midnight of the travel day, for ordering stops.
  int get sortKey {
    final m = RegExp(r'^(\d{1,2}):(\d{2}) (AM|PM)$').firstMatch(time);
    if (m == null) return dayOffset * 1440;
    final h = int.parse(m.group(1)!) % 12 + (m.group(3) == 'PM' ? 12 : 0);
    return dayOffset * 1440 + h * 60 + int.parse(m.group(2)!);
  }
}

class Passenger {
  String name;
  int age;
  String gender; // Male / Female
  String seatNo;
  Passenger({
    this.name = '',
    this.age = 0,
    this.gender = 'Male',
    this.seatNo = '',
  });

  /// "Prince Raj (M, 23) – Seat 4A"
  String get ticketLine {
    final g = gender.isEmpty ? '' : gender[0].toUpperCase();
    final seat = seatNo.isEmpty ? '' : l10nNow.seatSuffix(seatNo);
    return '$name ($g, $age)$seat';
  }
}

/// "2026-12-10" -> "Thu, 10 Dec 2026" (in the app's language, or [english]).
String prettyDate(String ymd, {bool english = false}) {
  final d = DateTime.tryParse(ymd);
  if (d == null) return ymd;
  return '${weekdayShort(d.weekday, english: english)}, ${d.day.toString().padLeft(2, '0')} ${monthShort(d.month, english: english)} ${d.year}';
}

/// "2026-12-10" -> "10 Dec 2026" (no weekday).
String dayMonthYear(String ymd) {
  final d = DateTime.tryParse(ymd);
  if (d == null) return ymd;
  return '${d.day.toString().padLeft(2, '0')} ${monthShort(d.month)} ${d.year}';
}

enum BookingStatus { upcoming, completed, cancelled }

class Booking {
  final String pnr;
  final String operator;
  final String type;
  final String fromCity;
  final String toCity;
  final String depDate;
  final String depTime;
  final String arrDate;
  final String arrTime;
  final String duration;
  final String seats;
  final int passengers;
  final int amount;
  final BookingStatus status;
  final Color color;

  // Live booking (empty for the old dummy bookings).
  final String id;
  final String busName;
  final List<Passenger> passengerList;
  final StopPoint? boarding;
  final StopPoint? dropping;
  final String qrData;
  final double total;
  final bool canCancel;
  final double refundAmount; // refunded (cancelled) or refund if cancelled now
  final DateTime? departureAt; // for Add to Calendar
  final int durationMinutes;
  final String bookingNo;
  final CancelRequest? cancelRequest;

  /// Crew of the trip and today's delay (only while the trip is ahead).
  final String driverName;
  final String driverPhone;
  final String conductorName;
  final String conductorPhone;
  final int delayMinutes;
  final String delayNote;

  /// "YYYY-MM-DD" of departure / arrival, for dates in English on the PDF.
  final String depYmd;
  final String arrYmd;

  const Booking({
    required this.pnr,
    required this.operator,
    required this.type,
    required this.fromCity,
    required this.toCity,
    required this.depDate,
    required this.depTime,
    required this.arrDate,
    required this.arrTime,
    required this.duration,
    required this.seats,
    required this.passengers,
    required this.amount,
    required this.status,
    required this.color,
    this.id = '',
    this.busName = '',
    this.passengerList = const [],
    this.boarding,
    this.dropping,
    this.qrData = '',
    this.total = 0,
    this.canCancel = false,
    this.refundAmount = 0,
    this.departureAt,
    this.durationMinutes = 0,
    this.bookingNo = '',
    this.cancelRequest,
    this.driverName = '',
    this.driverPhone = '',
    this.conductorName = '',
    this.conductorPhone = '',
    this.delayMinutes = 0,
    this.delayNote = '',
    this.depYmd = '',
    this.arrYmd = '',
  });

  /// Departure / arrival date in English (PDF ticket and shared text).
  String get depDateEn =>
      depYmd.isEmpty ? depDate : prettyDate(depYmd, english: true);
  String get arrDateEn =>
      arrYmd.isEmpty ? arrDate : prettyDate(arrYmd, english: true);

  /// One card from `GET /customer/bookings` (no passenger list or QR).
  factory Booking.fromCard(Map<String, dynamic> j) {
    final type = (j['busType'] ?? '') as String;
    final travelDate = (j['travelDate'] ?? '') as String;
    final total = ((j['amount'] ?? 0) as num).toDouble();
    final seats = ((j['seats'] as List?) ?? const []).map((s) => '$s').toList();
    return Booking(
      id: '${j['_id'] ?? ''}',
      pnr: (j['pnr'] ?? j['bookingNo'] ?? '') as String,
      operator: (j['operatorName'] ?? '') as String,
      type: type,
      fromCity: (j['fromCity'] ?? '') as String,
      toCity: (j['toCity'] ?? '') as String,
      depDate: prettyDate(travelDate),
      depTime: time12((j['departureTime'] ?? '') as String),
      arrDate: prettyDate((j['arrivalDate'] ?? travelDate) as String),
      depYmd: travelDate,
      arrYmd: (j['arrivalDate'] ?? travelDate) as String,
      arrTime: time12((j['arrivalTime'] ?? '') as String),
      duration: durationText(((j['durationMinutes'] ?? 0) as num).toInt()),
      seats: seats.join(', '),
      passengers: ((j['passengers'] ?? 0) as num).toInt(),
      amount: total.round(),
      total: total,
      status: switch (j['view']) {
        'cancelled' => BookingStatus.cancelled,
        'completed' => BookingStatus.completed,
        _ => BookingStatus.upcoming,
      },
      color: busTypeColor(type),
      canCancel: j['canCancel'] == true,
      refundAmount: ((j['refundAmount'] ?? 0) as num).toDouble(),
      cancelRequest: CancelRequest.fromJson(j['cancelRequest']),
    );
  }

  /// From `GET /customer/bookings/:id` (also returned by verify-payment).
  factory Booking.fromApi(Map<String, dynamic> j) {
    final trip = (j['trip'] as Map?)?.cast<String, dynamic>() ?? {};
    final fare = (j['fare'] as Map?)?.cast<String, dynamic>() ?? {};
    final ticket = (j['ticket'] as Map?)?.cast<String, dynamic>() ?? {};
    final seats = ((j['seats'] as List?) ?? const []).map((s) => '$s').toList();
    final type = (trip['busType'] ?? '') as String;
    StopPoint? stop(String key) {
      final m = (j[key] as Map?)?.cast<String, dynamic>();
      if (m == null) return null;
      return StopPoint.full(
        (m['name'] ?? '') as String,
        '',
        time12((m['time'] ?? '') as String),
        0,
        -1,
        (m['address'] ?? '') as String,
        (m['phone'] ?? '') as String,
        (m['mapUrl'] ?? '') as String,
      );
    }

    final travelDate = (j['travelDate'] ?? '') as String;
    final total = ((fare['total'] ?? 0) as num).toDouble();
    final actions = (j['actions'] as Map?)?.cast<String, dynamic>() ?? {};
    final cancellation = (j['cancellation'] as Map?)?.cast<String, dynamic>();
    final crew = (j['crew'] as Map?)?.cast<String, dynamic>() ?? {};
    final delay = (j['delay'] as Map?)?.cast<String, dynamic>();
    final departed =
        DateTime.tryParse('${j['departureAt'] ?? ''}')
            ?.isBefore(DateTime.now()) ??
        false;
    final status = j['status'] == 'cancelled'
        ? BookingStatus.cancelled
        : departed
        ? BookingStatus.completed
        : BookingStatus.upcoming;
    return Booking(
      id: '${j['_id'] ?? ''}',
      pnr: (j['pnr'] ?? j['bookingNo'] ?? '') as String,
      operator: (trip['operatorName'] ?? '') as String,
      busName: (trip['busName'] ?? '') as String,
      type: type,
      fromCity: (trip['fromCity'] ?? '') as String,
      toCity: (trip['toCity'] ?? '') as String,
      depDate: prettyDate(travelDate),
      depTime: time12((trip['departureTime'] ?? '') as String),
      arrDate: prettyDate((j['arrivalDate'] ?? travelDate) as String),
      depYmd: travelDate,
      arrYmd: (j['arrivalDate'] ?? travelDate) as String,
      arrTime: time12((j['arrivalTime'] ?? '') as String),
      duration: durationText(((trip['durationMinutes'] ?? 0) as num).toInt()),
      seats: seats.join(', '),
      passengers: ((j['passengers'] as List?) ?? const []).length,
      amount: total.round(),
      total: total,
      status: status,
      color: busTypeColor(type),
      passengerList: ((j['passengers'] as List?) ?? const []).map((p) {
        final m = (p as Map).cast<String, dynamic>();
        final g = (m['gender'] ?? '') as String;
        return Passenger(
          name: (m['name'] ?? '') as String,
          age: ((m['age'] ?? 0) as num).toInt(),
          gender: g.isEmpty ? '' : '${g[0].toUpperCase()}${g.substring(1)}',
          seatNo: '${m['seatNo'] ?? ''}',
        );
      }).toList(),
      boarding: stop('boarding'),
      dropping: stop('dropping'),
      qrData: (ticket['qrData'] ?? '') as String,
      departureAt: DateTime.tryParse('${j['departureAt'] ?? ''}')?.toLocal(),
      durationMinutes: ((trip['durationMinutes'] ?? 0) as num).toInt(),
      bookingNo: (j['bookingNo'] ?? '') as String,
      cancelRequest: CancelRequest.fromJson(j['cancelRequest']),
      driverName: '${crew['driver']?['name'] ?? ''}',
      driverPhone: '${crew['driver']?['phone'] ?? ''}',
      conductorName: '${crew['conductor']?['name'] ?? ''}',
      conductorPhone: '${crew['conductor']?['phone'] ?? ''}',
      delayMinutes: ((delay?['minutes'] ?? 0) as num).toInt(),
      delayNote: '${delay?['note'] ?? ''}',
      canCancel:
          actions['canCancel'] == true &&
          (DateTime.tryParse('${actions['cancelCutoffAt'] ?? ''}')
                  ?.isAfter(DateTime.now()) ??
              false),
      refundAmount:
          ((cancellation?['refundAmount'] ??
                      actions['refundIfCancelledNow'] ??
                      0)
                  as num)
              .toDouble(),
    );
  }
}

/// A customer's request to cancel a booking (an admin approves or rejects it).
class CancelRequest {
  final String status; // pending | approved | rejected
  final String reason;
  final String note; // admin's note to the customer
  final double refundEstimate;

  const CancelRequest({
    required this.status,
    this.reason = '',
    this.note = '',
    this.refundEstimate = 0,
  });

  bool get pending => status == 'pending';
  bool get rejected => status == 'rejected';

  static CancelRequest? fromJson(dynamic j) {
    if (j is! Map || (j['status'] ?? '') == '') return null;
    return CancelRequest(
      status: '${j['status']}',
      reason: '${j['reason'] ?? ''}',
      note: '${j['note'] ?? ''}',
      refundEstimate: ((j['refundEstimate'] ?? 0) as num).toDouble(),
    );
  }
}

enum NotifType { booking, offer, update }

class AppNotification {
  final String title;
  final String body;
  final String time;
  final String section; // Today / Yesterday / Earlier
  final NotifType type;
  final IconData icon;
  final Color color;
  final bool unread;
  const AppNotification({
    required this.title,
    required this.body,
    required this.time,
    required this.section,
    required this.type,
    required this.icon,
    required this.color,
    this.unread = false,
  });
}

class PopularRoute {
  final String from;
  final String to;
  final int price;
  final IconData icon;
  final Color color;
  const PopularRoute(this.from, this.to, this.price, this.icon, this.color);
}

class Coupon {
  final String code;
  final String title;
  final String description;
  final int discount; // flat amount for dummy UI
  const Coupon(this.code, this.title, this.description, this.discount);
}

/// Booking flow ke beech data ek screen se dusri screen tak le jaane ke liye.
class BookingDraft {
  BookingDraft._();
  static final BookingDraft instance = BookingDraft._();

  // Empty until the customer picks a city (Home / Search).
  String from = '';
  String to = '';
  DateTime date = DateTime.now();
  int passengerCount = 1;
  Bus? bus;
  List<String> seats = [];
  int boardingIndex = 0;
  int droppingIndex = 0;
  List<Passenger> passengers = [];
  String mobile = '';
  String email = '';
  bool whatsappUpdates = true;

  /// From the seat map (admin Settings); shown until the server quote arrives.
  int convenienceFee = 0;
  int maxSeatsPerBooking = 6;

  /// When the seat hold on [seats] ends (server holds them ~10 minutes).
  DateTime? holdExpiresAt;

  /// Coupon applied on Booking Summary, and the server's fare for it.
  String couponCode = '';
  FareQuote? quote;

  /// A bus picked from the search list. Defaults: first boarding point and
  /// the last dropping point (the destination). A different bus starts a
  /// fresh selection.
  void selectBus(Bus b) {
    final keep = bus?.scheduleId == b.scheduleId && b.scheduleId.isNotEmpty;
    final hadPoints = bus?.hasPoints ?? false;
    bus = b;
    if (!keep) {
      seats = [];
      passengers = [];
      couponCode = '';
      quote = null;
      holdExpiresAt = null;
    }
    if (!keep || !hadPoints) {
      // The stops the customer searched for (the bus card's places), else
      // the first boarding and the last dropping point.
      final bi = b.boardingPoints.indexWhere((p) => p.name == b.depPlace);
      final di = b.droppingPoints.indexWhere((p) => p.name == b.arrPlace);
      boardingIndex = bi < 0 ? 0 : bi;
      droppingIndex = di >= 0
          ? di
          : (b.droppingPoints.isEmpty ? 0 : b.droppingPoints.length - 1);
    }
  }

  /// Live boarding/dropping point picked, or null for a bus without points.
  StopPoint? get boardingPoint {
    final list = bus?.boardingPoints ?? const <StopPoint>[];
    return list.isEmpty ? null : list[boardingIndex.clamp(0, list.length - 1)];
  }

  StopPoint? get droppingPoint {
    final list = bus?.droppingPoints ?? const <StopPoint>[];
    return list.isEmpty ? null : list[droppingIndex.clamp(0, list.length - 1)];
  }

  /// The chosen stop, or the bus's own start / end when it has no stop list
  /// (never the demo stops for a real bus).
  StopPoint? get boardingStop =>
      boardingPoint ??
      (bus == null ? null : StopPoint(bus!.depPlace, from, bus!.depTime));
  StopPoint? get droppingStop =>
      droppingPoint ??
      (bus == null
          ? null
          : StopPoint(bus!.arrPlace, to, bus!.arrTime, bus!.nextDay ? 1 : 0));

  /// Fare of one seat label: sleeper berths ("U1", "U2"…) of a Seater +
  /// Sleeper bus have their own fare.
  int fareOf(String seatNo) {
    final b = bus;
    if (b == null) return 0;
    final berth = RegExp(r'^U\d+$').hasMatch(seatNo);
    // Fare of the stops picked now (the bus card's price is for the searched stops).
    final f = pairFare(boardingPoint, droppingPoint);
    if (f != null) return berth && f.sleeper != null ? f.sleeper! : f.seat;
    return berth && b.sleeperPrice != null ? b.sleeperPrice! : b.price;
  }

  /// Fare from [from] to [to] (null when unknown).
  ({int seat, int? sleeper})? pairFare(StopPoint? from, StopPoint? to) {
    if (from == null || to == null || from.index < 0 || to.index < 0) {
      return null;
    }
    return bus?.fares['${from.index}-${to.index}'];
  }

  int get seatFare => seats.fold(0, (sum, s) => sum + fareOf(s));

  /// Names of the chosen stops for the server (empty = whole route).
  String get boardingName => boardingStop?.name ?? '';
  String get droppingName => droppingStop?.name ?? '';

  /// Server total when quoted for these seats, else seat fare + fee (before GST).
  double get total => quote?.total ?? (seatFare + convenienceFee).toDouble();
}
