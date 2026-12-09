import 'package:flutter/material.dart';
import 'app.dart';
import 'core/settings/app_prefs.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await AppPrefs.instance.load();
  runApp(const LazyBusApp());
}
