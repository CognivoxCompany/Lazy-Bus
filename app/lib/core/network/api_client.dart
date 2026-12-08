import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';

import '../config/api_config.dart';

/// Error with a message that can be shown to the user as it is.
class ApiException implements Exception {
  final String message;
  final int status;
  final Map<String, dynamic>? body;
  ApiException(this.message, {this.status = 0, this.body});
  @override
  String toString() => message;
}

/// Small JSON client for the LazyBus backend. Every response is { success, message, data }.
class ApiClient {
  ApiClient._();
  static final ApiClient instance = ApiClient._();

  String? token;
  static const _timeout = Duration(seconds: 25);

  Map<String, String> _headers(bool auth) => {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    if (auth && token != null) 'Authorization': 'Bearer $token',
  };

  Future<Map<String, dynamic>> get(String path, {bool auth = true}) => _send(
    () => http.get(
      Uri.parse('${ApiConfig.baseUrl}$path'),
      headers: _headers(auth),
    ),
  );

  Future<Map<String, dynamic>> post(
    String path, [
    Map<String, dynamic>? body,
    bool auth = true,
  ]) => _send(
    () => http.post(
      Uri.parse('${ApiConfig.baseUrl}$path'),
      headers: _headers(auth),
      body: jsonEncode(body ?? {}),
    ),
  );

  Future<Map<String, dynamic>> patch(String path, Map<String, dynamic> body) =>
      _send(
        () => http.patch(
          Uri.parse('${ApiConfig.baseUrl}$path'),
          headers: _headers(true),
          body: jsonEncode(body),
        ),
      );

  Future<Map<String, dynamic>> delete(String path) => _send(
    () => http.delete(
      Uri.parse('${ApiConfig.baseUrl}$path'),
      headers: _headers(true),
    ),
  );

  /// Multipart upload of one image file (JPG/PNG/WEBP) as [field].
  Future<Map<String, dynamic>> upload(
    String path,
    String field,
    String filePath,
  ) => _send(() async {
    final ext = filePath.split('.').last.toLowerCase();
    final type = ext == 'png'
        ? 'png'
        : ext == 'webp'
        ? 'webp'
        : 'jpeg';
    final req =
        http.MultipartRequest('POST', Uri.parse('${ApiConfig.baseUrl}$path'))
          ..headers.addAll({
            'Accept': 'application/json',
            if (token != null) 'Authorization': 'Bearer $token',
          })
          ..files.add(
            await http.MultipartFile.fromPath(
              field,
              filePath,
              contentType: MediaType('image', type),
            ),
          );
    return http.Response.fromStream(await req.send());
  });

  Future<Map<String, dynamic>> _send(
    Future<http.Response> Function() run,
  ) async {
    http.Response res;
    try {
      res = await run().timeout(_timeout);
    } on SocketException {
      throw ApiException('No internet connection. Please check your network.');
    } on TimeoutException {
      throw ApiException('Server is taking too long. Please try again.');
    } on http.ClientException {
      throw ApiException('Could not reach the server. Please try again.');
    }
    Map<String, dynamic> json = {};
    try {
      final decoded = jsonDecode(utf8.decode(res.bodyBytes));
      if (decoded is Map<String, dynamic>) json = decoded;
    } catch (_) {}
    if (res.statusCode >= 400 || json['success'] == false) {
      final details = json['details'];
      final msg = details is Map && details.isNotEmpty
          ? details.values.join(' ')
          : (json['message'] as String?) ??
                'Something went wrong (${res.statusCode}).';
      throw ApiException(msg, status: res.statusCode, body: json);
    }
    final data = json['data'];
    return data is Map<String, dynamic> ? data : <String, dynamic>{};
  }
}
