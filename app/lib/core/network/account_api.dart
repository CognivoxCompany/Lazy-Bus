import 'api_client.dart';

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

/// Signed-in account lists: saved passengers.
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
}
