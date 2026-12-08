import 'package:flutter/material.dart';
import '../../core/network/booking_api.dart';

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
  final int seatsLeft;
  final List<String> amenities;
  final bool isAc;
  final bool isSleeper;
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
    required this.seatsLeft,
    required this.amenities,
    required this.isAc,
    required this.isSleeper,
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
      seatsLeft: ((j['seatsLeft'] ?? 0) as num).toInt(),
      amenities: (bus['amenities'] as List?)?.cast<String>() ?? const [],
      isAc: j['isAc'] == true,
      isSleeper: j['isSleeper'] == true,
      popular: j['popular'] == true,
      fillingFast: j['fillingFast'] == true,
      color: busTypeColor(type),
      imageUrl: images.isNotEmpty
          ? images.first
          : (bus['imageUrl'] ?? '') as String,
      description: (bus['description'] ?? '') as String,
      boardingPoints: stops('boarding'),
      droppingPoints: stops('dropping'),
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
  const StopPoint(this.name, this.address, this.time, [this.dayOffset = 0]);

  factory StopPoint.fromJson(Map<String, dynamic> j) => StopPoint(
    (j['name'] ?? '') as String,
    (j['city'] ?? '') as String,
    time12((j['time'] ?? '') as String),
    ((j['dayOffset'] ?? 0) as num).toInt(),
  );

  /// "05:00 PM" or "02:00 AM (+1 Day)"
  String get timeLabel => dayOffset > 0 ? '$time (+$dayOffset Day)' : time;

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
  Passenger({this.name = '', this.age = 0, this.gender = 'Male'});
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
  });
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

  String from = 'Delhi';
  String to = 'Jalandhar';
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
      boardingIndex = 0;
      droppingIndex = b.droppingPoints.isEmpty
          ? 0
          : b.droppingPoints.length - 1;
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

  int get seatFare => (bus?.price ?? 0) * seats.length;

  /// Server total when quoted for these seats, else seat fare + fee (before GST).
  double get total => quote?.total ?? (seatFare + convenienceFee).toDouble();
}
