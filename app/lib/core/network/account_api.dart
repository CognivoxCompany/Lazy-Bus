import 'package:flutter/foundation.dart';

import 'api_client.dart';
import '../../l10n/l10n.dart';

/// A frequent traveller saved on the account (`/customer/passengers`).
class SavedPassenger {
  final String id;
  final String name;
  final int age;
  final String gender; // male | female | other
  final bool isSelf;
  const SavedPassenger(this.id, this.name, this.age, this.gender, this.isSelf);

  /// "Male" / "Female" / "Other" for the UI.
  String get genderLabel =>
      gender.isEmpty ? '' : '${gender[0].toUpperCase()}${gender.substring(1)}';

  factory SavedPassenger.fromJson(Map<String, dynamic> j) => SavedPassenger(
    '${j['_id'] ?? ''}',
    (j['name'] ?? '') as String,
    ((j['age'] ?? 0) as num).toInt(),
    (j['gender'] ?? 'male') as String,
    j['isSelf'] == true,
  );
}

/// A place the customer usually boards from or gets off at (`/customer/addresses`).
class SavedAddress {
  final String id;
  final String label; // home | work | other
  final String name; // own name for "other", e.g. "Hostel"
  final String line1;
  final String landmark;
  final String city;
  final String state;
  final String pincode;
  final bool isDefault;
  const SavedAddress(this.id, this.label, this.name, this.line1, this.landmark,
      this.city, this.state, this.pincode, this.isDefault);

  /// "Home" / "Work" / own name / "Other".
  String get title => label == 'home'
      ? l10nNow.addressHome
      : label == 'work'
          ? l10nNow.addressWork
          : (name.isNotEmpty ? name : l10nNow.addressOther);

  /// "Near City Mall, Patna, Bihar - 800001"
  String get details => [
        if (landmark.isNotEmpty) l10nNow.nearLandmark(landmark),
        city,
        if (state.isNotEmpty) state,
      ].join(', ') +
      (pincode.isNotEmpty ? ' - $pincode' : '');

  factory SavedAddress.fromJson(Map<String, dynamic> j) => SavedAddress(
        '${j['_id'] ?? ''}',
        (j['label'] ?? 'home') as String,
        (j['name'] ?? '') as String,
        (j['line1'] ?? '') as String,
        (j['landmark'] ?? '') as String,
        (j['city'] ?? '') as String,
        (j['state'] ?? '') as String,
        (j['pincode'] ?? '') as String,
        j['isDefault'] == true,
      );
}

/// One message in the Notifications screen.
class AppNotice {
  final String id;
  final String type; // booking_confirmed, offer, announcement, ...
  final String tab; // booking | offer | update
  final String title;
  final String message;
  final DateTime createdAt;
  final String bookingId;
  bool read;
  AppNotice(
    this.id,
    this.type,
    this.tab,
    this.title,
    this.message,
    this.createdAt,
    this.bookingId,
    this.read,
  );

  factory AppNotice.fromJson(Map<String, dynamic> j) => AppNotice(
    '${j['_id'] ?? ''}',
    (j['type'] ?? '') as String,
    (j['tab'] ?? 'update') as String,
    (j['title'] ?? '') as String,
    (j['message'] ?? '') as String,
    DateTime.tryParse('${j['createdAt'] ?? ''}')?.toLocal() ?? DateTime.now(),
    '${j['bookingId'] ?? ''}' == 'null' ? '' : '${j['bookingId'] ?? ''}',
    j['read'] == true,
  );
}

class NoticePage {
  final List<AppNotice> items;
  final Map<String, int> counts; // all, booking, offer, update
  final int unread;
  final int page;
  final int pages;
  const NoticePage(this.items, this.counts, this.unread, this.page, this.pages);
  bool get hasMore => page < pages;
}

/// One login on Settings → Login Activity.
class LoginSession {
  final String id;
  final String device; // "Android app", "Chrome on Windows", ...
  final DateTime? loggedInAt;
  final String status; // active | logged_out | expired
  final bool current;
  const LoginSession(
    this.id,
    this.device,
    this.loggedInAt,
    this.status,
    this.current,
  );

  factory LoginSession.fromJson(Map<String, dynamic> j) => LoginSession(
    '${j['_id'] ?? ''}',
    (j['device'] ?? l10nNow.unknownDevice) as String,
    DateTime.tryParse('${j['loggedInAt'] ?? ''}')?.toLocal(),
    (j['status'] ?? 'active') as String,
    j['current'] == true,
  );
}

/// Signed-in account: saved passengers, notifications, preferences, logins.
class AccountApi {
  AccountApi._();
  static final AccountApi instance = AccountApi._();
  final _api = ApiClient.instance;

  /// The server keeps at most this many.
  static const passengerLimit = 20;

  Future<List<SavedPassenger>> passengers() async {
    final data = await _api.get('/customer/passengers');
    return ((data['passengers'] as List?) ?? const [])
        .map((p) => SavedPassenger.fromJson((p as Map).cast<String, dynamic>()))
        .toList();
  }

  Future<SavedPassenger> savePassenger({
    String id = '',
    required String name,
    required int age,
    required String gender,
    bool isSelf = false,
  }) async {
    final body = {
      'name': name.trim(),
      'age': age,
      'gender': gender.toLowerCase(),
      'isSelf': isSelf,
    };
    final data = id.isEmpty
        ? await _api.post('/customer/passengers', body)
        : await _api.patch('/customer/passengers/$id', body);
    return SavedPassenger.fromJson(
      (data['passenger'] as Map).cast<String, dynamic>(),
    );
  }

  Future<void> deletePassenger(String id) =>
      _api.delete('/customer/passengers/$id');

  /// The server keeps at most this many.
  static const addressLimit = 10;

  Future<List<SavedAddress>> addresses() async {
    final data = await _api.get('/customer/addresses');
    return ((data['addresses'] as List?) ?? const [])
        .map((a) => SavedAddress.fromJson((a as Map).cast<String, dynamic>()))
        .toList();
  }

  Future<SavedAddress> saveAddress({
    String id = '',
    required String label,
    String name = '',
    required String line1,
    String landmark = '',
    required String city,
    String state = '',
    String pincode = '',
    bool isDefault = false,
  }) async {
    final body = {
      'label': label,
      'name': label == 'other' ? name.trim() : '',
      'line1': line1.trim(),
      'landmark': landmark.trim(),
      'city': city.trim(),
      'state': state.trim(),
      'pincode': pincode.trim(),
      'isDefault': isDefault,
    };
    final data = id.isEmpty
        ? await _api.post('/customer/addresses', body)
        : await _api.patch('/customer/addresses/$id', body);
    return SavedAddress.fromJson((data['address'] as Map).cast<String, dynamic>());
  }

  Future<void> deleteAddress(String id) => _api.delete('/customer/addresses/$id');

  /// Unread notifications, for the red dot on the bell.
  static final unread = ValueNotifier<int>(0);

  /// tab: all | booking | offer | update
  Future<NoticePage> notifications({String tab = 'all', int page = 1}) async {
    final q = Uri(queryParameters: {'tab': tab, 'page': '$page', 'limit': '30'})
        .query;
    final data = await _api.get('/customer/notifications?$q');
    final counts = (data['counts'] as Map?)?.cast<String, dynamic>() ?? {};
    final pg = (data['pagination'] as Map?)?.cast<String, dynamic>() ?? {};
    final unreadCount = ((data['unread'] ?? 0) as num).toInt();
    unread.value = unreadCount;
    return NoticePage(
      ((data['items'] as List?) ?? const [])
          .map((n) => AppNotice.fromJson((n as Map).cast<String, dynamic>()))
          .toList(),
      counts.map((k, v) => MapEntry(k, (v as num).toInt())),
      unreadCount,
      ((pg['page'] ?? 1) as num).toInt(),
      ((pg['pages'] ?? 1) as num).toInt(),
    );
  }

  /// Marks [ids] as read, or everything when [all].
  Future<void> markRead({List<String> ids = const [], bool all = false}) async {
    await _api.post('/customer/notifications/read', {
      if (all) 'all': true else 'ids': ids,
    });
    unread.value = all ? 0 : (unread.value - ids.length).clamp(0, 1 << 30);
  }

  /// Refreshes only the unread count (bell dot).
  Future<void> refreshUnread() async {
    try {
      final data = await _api.get('/customer/notifications?limit=1');
      unread.value = ((data['unread'] ?? 0) as num).toInt();
    } catch (_) {}
  }

  /// { push, email, sms } switches from Settings.
  Future<Map<String, bool>> notificationPrefs() async {
    final data = await _api.get('/customer/preferences');
    final p = (data['preferences'] as Map?)?.cast<String, dynamic>() ?? {};
    final n = (p['notifications'] as Map?)?.cast<String, dynamic>() ?? {};
    return {
      for (final k in ['push', 'email', 'sms']) k: n[k] != false,
    };
  }

  Future<void> setNotificationPref(String key, bool on) =>
      _api.patch('/customer/preferences', {
        'notifications': {key: on},
      });

  Future<List<LoginSession>> sessions() async {
    final data = await _api.get('/customer/sessions');
    return ((data['sessions'] as List?) ?? const [])
        .map((s) => LoginSession.fromJson((s as Map).cast<String, dynamic>()))
        .toList();
  }

  Future<void> revokeSession(String id) =>
      _api.delete('/customer/sessions/$id');

  /// Logs out every other device; returns how many.
  Future<int> revokeOtherSessions() async {
    final data = await _api.post('/customer/sessions/revoke-others');
    return ((data['revoked'] ?? 0) as num).toInt();
  }
}
