import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../network/account_api.dart';
import '../network/api_client.dart';
import '../push/push_service.dart';
import '../settings/app_prefs.dart';
import '../../l10n/l10n.dart';

/// The signed-in customer. The token is kept on the phone; the user is always re-read from the backend.
class Session extends ChangeNotifier {
  Session._();
  static final Session instance = Session._();

  static const _tokenKey = 'lazybus_token';
  final _api = ApiClient.instance;
  Map<String, dynamic>? user;

  bool get isLoggedIn => user != null;
  String get firstName =>
      (user?['firstName'] as String?)?.trim().isNotEmpty == true
      ? user!['firstName']
      : 'Traveller';
  String get displayName {
    final n = [
      user?['firstName'],
      user?['lastName'],
    ].where((x) => x is String && x.trim().isNotEmpty).join(' ');
    return n.isNotEmpty ? n : (user?['email'] ?? 'Traveller');
  }

  String get email => (user?['email'] as String?) ?? '';
  String get phone =>
      (user?['phone'] as String?) ?? (user?['contactPhone'] as String?) ?? '';

  /// A verified phone (phone login) or a typed one (contactPhone).
  bool get hasVerifiedPhone =>
      ((user?['phone'] as String?) ?? '').trim().isNotEmpty;

  /// New account (or an old one) without a name or a mobile number: the
  /// "Almost done" screen asks for them right after login.
  bool get needsProfile {
    if (!isLoggedIn) return false;
    final first = (user?['firstName'] as String?)?.trim() ?? '';
    return first.isEmpty || phone.trim().isEmpty;
  }

  /// Called on the splash screen. Returns true when a saved login is still valid.
  Future<bool> restore() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString(_tokenKey);
    if (saved == null) return false;
    _api.token = saved;
    try {
      final data = await _api.get('/auth/me');
      final u = Map<String, dynamic>.from(data['user'] as Map);
      if (!_isCustomer(u)) {
        await logout();
        return false;
      }
      user = u;
      notifyListeners();
      AccountApi.instance.refreshUnread();
      AppPrefs.instance.pullFromAccount();
      PushService.instance.register();
      return true;
    } on ApiException catch (e) {
      if (e.status == 401 || e.status == 403) await _clear();
      return false;
    }
  }

  Future<int> sendEmailOtp(String email) async {
    final data = await _api.post('/auth/email-otp/send', {
      'email': email,
    }, false);
    return (data['resendAfterSeconds'] as num?)?.toInt() ?? 60;
  }

  /// Verifies the code; `register` carries the Register tab fields (first/last name, phone).
  Future<void> verifyEmailOtp(
    String email,
    String otp, {
    Map<String, String>? register,
  }) async {
    final body = <String, dynamic>{'email': email, 'otp': otp};
    register?.forEach((k, v) {
      if (v.trim().isNotEmpty) body[k] = v.trim();
    });
    final data = await _api.post('/auth/email-otp/verify', body, false);
    await _save(data);
  }

  bool _googleReady = false;

  /// Continue with Google: Google account → Firebase → `/auth/firebase`.
  /// Returns false when the person closed the account picker.
  Future<bool> signInWithGoogle() async {
    try {
      final google = GoogleSignIn.instance;
      if (!_googleReady) {
        await google
            .initialize(); // web client id comes from google-services.json
        _googleReady = true;
      }
      final account = await google.authenticate();
      final googleIdToken = account.authentication.idToken;
      if (googleIdToken == null) {
        throw ApiException(l10nNow.errGoogleNoAccount);
      }
      await _firebaseLogin(
        GoogleAuthProvider.credential(idToken: googleIdToken),
      );
      return true;
    } on GoogleSignInException catch (e) {
      if (e.code == GoogleSignInExceptionCode.canceled) return false;
      debugPrint('[google] ${e.code}: ${e.description}');
      throw ApiException(l10nNow.errGoogleUnavailable);
    } on FirebaseAuthException catch (e) {
      debugPrint('[google] firebase ${e.code}: ${e.message}');
      throw ApiException(l10nNow.errGoogleFailed);
    }
  }

  /// Firebase sign-in, then the backend login with Firebase's ID token.
  Future<void> _firebaseLogin(AuthCredential credential) async {
    final cred = await FirebaseAuth.instance.signInWithCredential(credential);
    await _backendLogin(cred.user);
  }

  /// LazyBus login with the Firebase user's ID token.
  Future<void> _backendLogin(User? user) async {
    final idToken = await user?.getIdToken();
    if (idToken == null) throw ApiException(l10nNow.errLoginFailed);
    final data = await _api.post('/auth/firebase', {'idToken': idToken}, false);
    await _save(data);
  }

  /// Android can read the SMS itself; the OTP screen listens and logs in.
  final autoPhoneCredential = ValueNotifier<PhoneAuthCredential?>(null);

  /// Mobile OTP: Firebase sends the SMS. `phone` is 10 digits (India).
  Future<PhoneOtp> sendPhoneOtp(String phone, {int? resendToken}) {
    final done = Completer<PhoneOtp>();
    autoPhoneCredential.value = null;
    FirebaseAuth.instance
        .verifyPhoneNumber(
          phoneNumber: '+91$phone',
          forceResendingToken: resendToken,
          timeout: const Duration(seconds: 60),
          codeSent: (id, token) {
            if (!done.isCompleted) done.complete(PhoneOtp(id, token));
          },
          verificationCompleted: (credential) =>
              autoPhoneCredential.value = credential,
          verificationFailed: (e) {
            debugPrint('[phone] ${e.code}: ${e.message}');
            if (!done.isCompleted) done.completeError(_phoneError(e));
          },
          codeAutoRetrievalTimeout: (_) {},
        )
        .catchError((Object e) {
          if (!done.isCompleted) {
            done.completeError(e is FirebaseAuthException ? _phoneError(e) : e);
          }
        });
    return done.future;
  }

  /// Checks the 6-digit SMS code and logs in. [phone]: the 10 digits the code was sent to.
  Future<void> verifyPhoneOtp(
    String verificationId,
    String code, {
    String phone = '',
  }) => loginWithPhoneCredential(
    PhoneAuthProvider.credential(verificationId: verificationId, smsCode: code),
    phone: phone,
  );

  Future<void> loginWithPhoneCredential(
    PhoneAuthCredential credential, {
    String phone = '',
  }) async {
    try {
      await _firebaseLogin(credential);
    } on FirebaseAuthException catch (e) {
      debugPrint('[phone] ${e.code}: ${e.message}');
      // The code was already used: Android read the SMS and signed in to Firebase by itself, or a
      // first try got past Firebase but not the LazyBus login. Firebase already knows this number,
      // so finish the LazyBus login with it instead of saying "OTP expired".
      final user = FirebaseAuth.instance.currentUser;
      final used =
          e.code == 'session-expired' ||
          e.code == 'code-expired' ||
          e.code == 'invalid-verification-id';
      if (used &&
          user?.phoneNumber != null &&
          (phone.isEmpty || user!.phoneNumber == '+91$phone')) {
        await _backendLogin(user);
        return;
      }
      throw _phoneError(e);
    }
  }

  static ApiException _phoneError(FirebaseAuthException e) =>
      ApiException(switch (e.code) {
        'invalid-phone-number' => l10nNow.errInvalidMobile,
        'invalid-verification-code' => l10nNow.errWrongOtp,
        'session-expired' || 'code-expired' => l10nNow.errOtpExpired,
        'too-many-requests' || 'quota-exceeded' => l10nNow.errTooManyAttempts,
        'network-request-failed' => l10nNow.errCheckInternet,
        _ => l10nNow.errPhoneOtpUnavailable,
      });

  static bool _isCustomer(Map<String, dynamic> u) =>
      (u['role'] ?? 'customer') == 'customer';

  Future<void> _save(Map<String, dynamic> data) async {
    final token = data['token'] as String?;
    if (token == null) throw ApiException(l10nNow.errLoginFailed);
    _api.token = token;
    final u = Map<String, dynamic>.from(data['user'] as Map);
    // The app is for customers; an admin account can't book (the server allows
    // /customer/* only to customers), so end that login straight away.
    if (!_isCustomer(u)) {
      await logout();
      throw ApiException(l10nNow.errAdminAccount);
    }
    user = u;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, token);
    notifyListeners();
    AccountApi.instance.refreshUnread();
    AppPrefs.instance.pullFromAccount();
    PushService.instance.register();
  }

  /// Profile screen: fresh user, booking stats and saved counts.
  Future<Map<String, dynamic>> summary() async {
    final data = await _api.get('/customer/profile/summary');
    _setUser(data['user']);
    AccountApi.unread.value = ((data['unreadNotifications'] ?? 0) as num)
        .toInt();
    return data;
  }

  /// Personal Information: firstName, lastName, contactPhone, gender, dateOfBirth.
  Future<void> updateProfile(Map<String, dynamic> fields) async {
    final data = await _api.patch('/customer/profile', fields);
    _setUser(data['user']);
  }

  Future<void> uploadPhoto(String filePath) async {
    final data = await _api.upload(
      '/customer/profile/photo',
      'photo',
      filePath,
    );
    _setUser(data['user']);
  }

  Future<void> removePhoto() async {
    final data = await _api.delete('/customer/profile/photo');
    _setUser(data['user']);
  }

  String get photoUrl {
    final p = user?['profileImage'];
    if (p is String) return p;
    if (p is Map) return (p['url'] ?? '') as String;
    return '';
  }

  void _setUser(Object? u) {
    if (u is Map) {
      user = Map<String, dynamic>.from(u);
      notifyListeners();
    }
  }

  Future<void> logout() async {
    try {
      await _api.post('/auth/logout');
    } catch (_) {}
    await _clear();
  }

  /// Closes the account for good (server keeps only anonymous trip records).
  /// Throws [ApiException] with a message to show, e.g. when a trip is upcoming.
  Future<void> deleteAccount() async {
    await _api.post('/customer/account/delete', {'confirm': 'DELETE'});
    await _clear();
  }

  Future<void> _clear() async {
    _api.token = null;
    // Google: show the account picker again next time.
    try {
      await FirebaseAuth.instance.signOut();
      if (_googleReady) await GoogleSignIn.instance.signOut();
    } catch (_) {}
    user = null;
    AccountApi.unread.value = 0;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
    notifyListeners();
  }
}

/// A sent SMS code: what the OTP screen needs to check it or send it again.
class PhoneOtp {
  final String verificationId;
  final int? resendToken;
  const PhoneOtp(this.verificationId, this.resendToken);
}
