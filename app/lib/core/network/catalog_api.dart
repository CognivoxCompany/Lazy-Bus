import 'package:flutter/foundation.dart';

import '../../l10n/l10n.dart';
import '../../shared/models/models.dart';
import 'api_client.dart';

/// Cities the customer can pick, from `GET /public/cities`.
class CityList {
  final List<String> from;
  final List<String> to;
  final Set<String> pairs; // "Delhi|Jalandhar"
  const CityList(this.from, this.to, this.pairs);

  static const empty = CityList([], [], {});

  bool runs(String from, String to) => pairs.contains('$from|$to');

  /// Destinations served from [from] (all destinations if none match).
  List<String> toFrom(String from) {
    final served = to.where((c) => runs(from, c)).toList();
    return served.isEmpty ? to : served;
  }

  factory CityList.fromJson(Map<String, dynamic> j) => CityList(
    ((j['from'] as List?) ?? const []).cast<String>(),
    ((j['to'] as List?) ?? const []).cast<String>(),
    ((j['pairs'] as List?) ?? const [])
        .map((p) => '${(p as Map)['from']}|${p['to']}')
        .toSet(),
  );
}

/// Refer & Earn as set by admin: on/off and the rewards ({type, value, maxAmount}).
class ReferralInfo {
  final bool enabled;
  final Map<String, dynamic> you;
  final Map<String, dynamic> friend;
  const ReferralInfo(this.enabled, this.you, this.friend);

  static const fallback = ReferralInfo(
    true,
    {'type': 'flat', 'value': 100},
    {'type': 'flat', 'value': 100},
  );

  factory ReferralInfo.fromJson(Map<String, dynamic> m) => ReferralInfo(
    m['enabled'] != false,
    (m['you'] as Map?)?.cast<String, dynamic>() ?? fallback.you,
    (m['friend'] as Map?)?.cast<String, dynamic>() ?? fallback.friend,
  );
}

/// What the Home screen shows, from `GET /public/home`.
class HomeData {
  final CityList cities;
  final List<PopularRouteInfo> popularRoutes;
  final List<Coupon> offers;
  const HomeData(this.cities, this.popularRoutes, this.offers);
}

class PopularRouteInfo {
  final String from;
  final String to;
  final int fromFare;
  final int durationMinutes;

  /// Photo of a bus on this route, or null.
  final String? imageUrl;

  /// Recommended routes only: the stop near the customer's address.
  final String? nearStop;
  const PopularRouteInfo(
    this.from,
    this.to,
    this.fromFare,
    this.durationMinutes, [
    this.imageUrl,
    this.nearStop,
  ]);

  factory PopularRouteInfo.fromJson(Map<String, dynamic> m) => PopularRouteInfo(
    (m['from'] ?? '') as String,
    (m['to'] ?? '') as String,
    ((m['fromFare'] ?? 0) as num).round(),
    ((m['durationMinutes'] ?? 0) as num).toInt(),
    (m['imageUrl'] as String?)?.isNotEmpty == true
        ? m['imageUrl'] as String
        : null,
    (m['nearStop'] as String?)?.isNotEmpty == true
        ? m['nearStop'] as String
        : null,
  );
}

/// Result of a bus search.
class TripSearch {
  final List<Bus> buses;
  final int convenienceFee;
  final int maxSeatsPerBooking;

  /// No bus that day: the next date a bus runs (null if none soon).
  final DateTime? nextDate;
  const TripSearch(
    this.buses,
    this.convenienceFee,
    this.maxSeatsPerBooking, [
    this.nextDate,
  ]);
}

/// Public (no login) catalogue calls: cities, home, bus search, trip details.
class CatalogApi {
  CatalogApi._();
  static final CatalogApi instance = CatalogApi._();
  final _api = ApiClient.instance;

  /// Latest Refer & Earn settings (updated with every Home load).
  final referral = ValueNotifier<ReferralInfo>(ReferralInfo.fallback);

  CityList _cities = CityList.empty;
  DateTime? _citiesAt;

  /// Cached for 10 minutes; the city list rarely changes.
  Future<CityList> cities({bool refresh = false}) async {
    final fresh =
        _citiesAt != null &&
        DateTime.now().difference(_citiesAt!) < const Duration(minutes: 10);
    if (!refresh && fresh && _cities.from.isNotEmpty) return _cities;
    final data = await _api.get('/public/cities', auth: false);
    _cities = CityList.fromJson(data);
    _citiesAt = DateTime.now();
    return _cities;
  }

  /// Routes near the customer's address (city, area, landmark, state).
  Future<List<PopularRouteInfo>> recommended(List<String> places) async {
    // Most useful first (city, landmark, state), then the rest; drop repeats,
    // numbers, PIN codes and "India". The server reads only the first few.
    final seen = <String>{};
    final clean = <String>[];
    for (final raw in places) {
      final p = raw
          .replaceAll(',', ' ')
          .replaceAll(RegExp(r'\b\d{6}\b'), '')
          .trim();
      final k = p.toLowerCase();
      if (k == 'india' || !RegExp(r'[a-zA-Z]{3}').hasMatch(p)) continue;
      if (seen.add(k)) clean.add(p);
    }
    final q = Uri(queryParameters: {'places': clean.take(10).join(',')}).query;
    final data = await _api.get('/public/recommended-routes?$q', auth: false);
    return ((data['items'] as List?) ?? const [])
        .map(
          (r) => PopularRouteInfo.fromJson((r as Map).cast<String, dynamic>()),
        )
        .toList();
  }

  Future<HomeData> home() async {
    final data = await _api.get('/public/home', auth: false);
    final cities = CityList.fromJson(
      (data['cities'] as Map?)?.cast<String, dynamic>() ?? {},
    );
    if (cities.from.isNotEmpty) {
      _cities = cities;
      _citiesAt = DateTime.now();
    }
    final popular = ((data['popularRoutes'] as List?) ?? const [])
        .map(
          (r) => PopularRouteInfo.fromJson((r as Map).cast<String, dynamic>()),
        )
        .toList();
    final offers = ((data['offers'] as List?) ?? const []).map((o) {
      final m = (o as Map).cast<String, dynamic>();
      final value = ((m['discountValue'] ?? 0) as num).round();
      final desc = (m['description'] ?? '') as String;
      return Coupon(
        (m['code'] ?? '') as String,
        // Banner reads "Flat <title>", e.g. "Flat 10% OFF" / "Flat ₹100 OFF".
        m['discountType'] == 'percent'
            ? l10nNow.percentOff('$value')
            : l10nNow.rupeesOff('$value'),
        desc.isNotEmpty ? desc : (m['offerText'] ?? '') as String,
        value,
      );
    }).toList();
    if (data['referral'] is Map) {
      referral.value = ReferralInfo.fromJson(
        (data['referral'] as Map).cast<String, dynamic>(),
      );
    }
    return HomeData(cities, popular, offers);
  }

  Future<TripSearch> searchTrips(String from, String to, DateTime date) async {
    final q = Uri(
      queryParameters: {'from': from, 'to': to, 'date': apiDate(date)},
    ).query;
    final data = await _api.get('/public/trips?$q', auth: false);
    final pricing = (data['pricing'] as Map?)?.cast<String, dynamic>() ?? {};
    return TripSearch(
      ((data['items'] as List?) ?? const [])
          .map((t) => Bus.fromTrip((t as Map).cast<String, dynamic>()))
          .toList(),
      ((pricing['convenienceFee'] ?? 0) as num).round(),
      ((pricing['maxSeatsPerBooking'] ?? 6) as num).toInt(),
      DateTime.tryParse('${data['nextDate'] ?? ''}'),
    );
  }

  /// Full trip: photo, description, boarding/dropping points with times, ratings.
  /// [boarding] / [dropping]: the stops of the search, for times and fares of that part of the route.
  Future<TripDetails> tripDetails(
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
    final data = await _api.get('/public/trips/$scheduleId?$q', auth: false);
    return TripDetails.fromJson(data);
  }
}

class Review {
  final String name;
  final int rating;
  final String comment;
  final List<String> tags;
  final String date;
  const Review(this.name, this.rating, this.comment, this.tags, this.date);

  factory Review.fromJson(Map<String, dynamic> j) => Review(
    (j['reviewerName'] ?? j['name'] ?? 'Traveller') as String,
    ((j['rating'] ?? 0) as num).toInt(),
    (j['comment'] ?? '') as String,
    ((j['tags'] as List?) ?? const []).cast<String>(),
    ((j['createdAt'] ?? j['travelDate'] ?? '') as String),
  );
}

class TripDetails {
  final Bus bus;
  final double? average;
  final int count;
  final Map<int, int> percent; // star -> %
  final List<Review> reviews;
  const TripDetails(
    this.bus,
    this.average,
    this.count,
    this.percent,
    this.reviews,
  );

  factory TripDetails.fromJson(Map<String, dynamic> j) {
    final r = (j['ratings'] as Map?)?.cast<String, dynamic>() ?? {};
    final pct = (r['percent'] as Map?)?.cast<String, dynamic>() ?? {};
    final avg = r['average'];
    return TripDetails(
      Bus.fromTrip(j),
      avg is num ? avg.toDouble() : null,
      ((r['count'] ?? 0) as num).toInt(),
      {for (var s = 1; s <= 5; s++) s: ((pct['$s'] ?? 0) as num).round()},
      ((r['reviews'] as List?) ?? const [])
          .map((x) => Review.fromJson((x as Map).cast<String, dynamic>()))
          .toList(),
    );
  }
}
