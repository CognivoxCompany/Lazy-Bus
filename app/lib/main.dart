import 'package:flutter/material.dart';
import 'app.dart';
import 'core/push/push_service.dart';
import 'core/settings/app_prefs.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await AppPrefs.instance.load();
  await PushService.instance.init();
  runApp(const LazyBusApp());
}
