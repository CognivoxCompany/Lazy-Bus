/// Backend address. Default is the live server, so an installed APK works on any phone.
/// For a local backend: flutter run --dart-define=API_URL=http://10.0.2.2:5000/api
class ApiConfig {
  ApiConfig._();

  static const String baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'https://api.lazybus.in/api',
  );
}
