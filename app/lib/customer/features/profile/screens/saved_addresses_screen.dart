import 'package:flutter/material.dart';
import 'package:geocoding/geocoding.dart';
import 'package:geolocator/geolocator.dart';

import '../../../../core/network/account_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

/// Profile → Saved Addresses: places the customer usually boards from or gets off at.
class SavedAddressesScreen extends StatefulWidget {
  const SavedAddressesScreen({super.key});

  @override
  State<SavedAddressesScreen> createState() => _SavedAddressesScreenState();
}

class _SavedAddressesScreenState extends State<SavedAddressesScreen> {
  final _api = AccountApi.instance;
  List<SavedAddress>? _list;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _error = null);
    try {
      final list = await _api.addresses();
      if (mounted) setState(() => _list = list);
    } catch (e) {
      if (mounted) setState(() => _error = '$e');
    }
  }

  void _toast(String msg) => ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(msg)));

  Future<void> _edit([SavedAddress? a]) async {
    if (a == null && (_list?.length ?? 0) >= AccountApi.addressLimit) {
      _toast(context.l10n.addressLimit('${AccountApi.addressLimit}'));
      return;
    }
    final saved = await showAddressForm(
      context,
      a,
      first: (_list?.isEmpty ?? true),
    );
    if (saved != null && mounted) {
      _toast(
        a == null ? context.l10n.addressSaved : context.l10n.addressUpdated,
      );
      _load();
    }
  }

  Future<void> _makeDefault(SavedAddress a) async {
    try {
      await _api.saveAddress(
        id: a.id,
        label: a.label,
        name: a.name,
        line1: a.line1,
        landmark: a.landmark,
        city: a.city,
        state: a.state,
        pincode: a.pincode,
        isDefault: true,
      );
      if (mounted) {
        _toast(context.l10n.defaultAddressSet(a.title));
        _load();
      }
    } catch (e) {
      if (mounted) _toast('$e');
    }
  }

  Future<void> _delete(SavedAddress a) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(context.l10n.removeAddressQ),
        content: Text(context.l10n.removeAddressBody(a.title, a.line1)),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: Text(context.l10n.keep),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: TextButton.styleFrom(foregroundColor: AppColors.red),
            child: Text(context.l10n.remove),
          ),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await _api.deleteAddress(a.id);
      if (!mounted) return;
      _toast(context.l10n.addressRemoved);
      _load();
    } catch (e) {
      if (mounted) _toast('$e');
    }
  }

  IconData _icon(String label) => switch (label) {
    'home' => Icons.home_outlined,
    'work' => Icons.work_outline,
    _ => Icons.location_on_outlined,
  };

  @override
  Widget build(BuildContext context) {
    final list = _list;
    return HeaderScaffold(
      title: context.l10n.savedAddresses,
      subtitle: context.l10n.savedAddressesSub,
      headerHeight: 180,
      bottomBar: Container(
        color: AppColors.surface,
        padding: EdgeInsets.fromLTRB(
          16,
          10,
          16,
          12 + MediaQuery.of(context).padding.bottom,
        ),
        child: GradientButton(
          label: context.l10n.addAddress,
          icon: Icons.add_location_alt_outlined,
          height: 48,
          onTap: () => _edit(),
        ),
      ),
      children: [
        if (_error != null)
          AppCard(
            child: Column(
              children: [
                Icon(
                  Icons.cloud_off_outlined,
                  size: 40,
                  color: AppColors.textGrey,
                ),
                const SizedBox(height: 8),
                Text(_error!, textAlign: TextAlign.center),
                TextButton.icon(
                  onPressed: _load,
                  icon: const Icon(Icons.refresh),
                  label: Text(context.l10n.tryAgain),
                ),
              ],
            ),
          )
        else if (list == null)
          const Padding(
            padding: EdgeInsets.all(40),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (list.isEmpty)
          AppCard(
            child: Column(
              children: [
                Icon(
                  Icons.location_on_outlined,
                  size: 40,
                  color: AppColors.textGrey,
                ),
                SizedBox(height: 8),
                Text(
                  context.l10n.noSavedAddresses,
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          )
        else
          ...list.map(
            (a) => AppCard(
              padding: const EdgeInsets.fromLTRB(12, 10, 4, 6),
              borderColor: a.isDefault ? AppColors.primary : null,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CircleAvatar(
                    radius: 22,
                    backgroundColor: AppColors.tint,
                    child: Icon(_icon(a.label), color: AppColors.primary),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Flexible(
                              child: Text(
                                a.title,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 15.5,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                            if (a.isDefault) ...[
                              const SizedBox(width: 6),
                              Pill(context.l10n.defaultBadge),
                            ],
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text(a.line1, style: const TextStyle(fontSize: 13)),
                        Text(
                          a.details,
                          style: TextStyle(
                            fontSize: 12,
                            color: AppColors.textGrey,
                          ),
                        ),
                        if (!a.isDefault)
                          TextButton(
                            onPressed: () => _makeDefault(a),
                            style: TextButton.styleFrom(
                              padding: EdgeInsets.zero,
                              minimumSize: const Size(0, 32),
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            ),
                            child: Text(
                              context.l10n.setAsDefault,
                              style: TextStyle(fontSize: 12.5),
                            ),
                          )
                        else
                          const SizedBox(height: 6),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => _edit(a),
                    icon: const Icon(
                      Icons.edit_outlined,
                      color: AppColors.primary,
                    ),
                  ),
                  IconButton(
                    onPressed: () => _delete(a),
                    icon: const Icon(
                      Icons.delete_outline,
                      color: AppColors.red,
                    ),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

/// Add / edit a saved address. Returns the saved address, or null.
/// [first]: the first address always becomes the default.
Future<SavedAddress?> showAddressForm(
  BuildContext context,
  SavedAddress? a, {
  bool first = false,
}) => showModalBottomSheet<SavedAddress>(
  context: context,
  isScrollControlled: true,
  shape: const RoundedRectangleBorder(
    borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
  ),
  builder: (_) => _AddressForm(a, first),
);

class _AddressForm extends StatefulWidget {
  final SavedAddress? a;
  final bool first;
  const _AddressForm(this.a, this.first);

  @override
  State<_AddressForm> createState() => _AddressFormState();
}

class _AddressFormState extends State<_AddressForm> {
  late String _label = widget.a?.label ?? 'home';
  late final _name = TextEditingController(text: widget.a?.name ?? '');
  late final _line1 = TextEditingController(text: widget.a?.line1 ?? '');
  late final _landmark = TextEditingController(text: widget.a?.landmark ?? '');
  late final _city = TextEditingController(text: widget.a?.city ?? '');
  late final _state = TextEditingController(text: widget.a?.state ?? '');
  late final _pincode = TextEditingController(text: widget.a?.pincode ?? '');
  late bool _isDefault = widget.a?.isDefault ?? widget.first;
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    for (final c in [_name, _line1, _landmark, _city, _state, _pincode]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _save() async {
    final pin = _pincode.text.trim();
    String? err;
    if (_label == 'other' && _name.text.trim().isEmpty) {
      err = context.l10n.errAddressName;
    } else if (_line1.text.trim().length < 3) {
      err = context.l10n.errAddressLine;
    } else if (_city.text.trim().length < 2) {
      err = context.l10n.errCity;
    } else if (pin.isNotEmpty && !RegExp(r'^[1-9]\d{5}$').hasMatch(pin)) {
      err = context.l10n.errPinCode;
    }
    if (err != null) {
      setState(() => _error = err);
      return;
    }
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final saved = await AccountApi.instance.saveAddress(
        id: widget.a?.id ?? '',
        label: _label,
        name: _name.text,
        line1: _line1.text,
        landmark: _landmark.text,
        city: _city.text,
        state: _state.text,
        pincode: pin,
        isDefault: _isDefault,
      );
      if (mounted) Navigator.pop(context, saved);
    } catch (e) {
      if (mounted) {
        setState(() {
          _saving = false;
          _error = '$e';
        });
      }
    }
  }

  bool _locating = false;

  void _snack(String msg, {SnackBarAction? action}) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(msg), action: action));
  }

  /// Asks for location permission, reads the phone's position and fills the form from it.
  Future<void> _useMyLocation() async {
    if (_locating) return;
    final t = context.l10n;
    setState(() => _locating = true);
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        _snack(
          t.locationOff,
          action: SnackBarAction(
            label: t.openPhoneSettings,
            onPressed: Geolocator.openLocationSettings,
          ),
        );
        return;
      }
      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) {
        perm = await Geolocator.requestPermission();
      }
      if (perm == LocationPermission.deniedForever) {
        _snack(
          t.locationBlocked,
          action: SnackBarAction(
            label: t.openPhoneSettings,
            onPressed: Geolocator.openAppSettings,
          ),
        );
        return;
      }
      if (perm == LocationPermission.denied) {
        _snack(t.locationDenied);
        return;
      }
      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 20),
        ),
      );
      final places = await Geocoding(locale: const Locale('en', 'IN'))
          .placemarkFromCoordinates(pos.latitude, pos.longitude);
      if (!mounted) return;
      if (places.isEmpty) {
        _snack(t.locationFailed);
        return;
      }
      // The phone's geocoder often gives several results (street, area,
      // town, district); use all of them and fill each field from the best.
      String clean(String? v) => (v ?? '').trim();
      bool plusCode(String x) =>
          RegExp(r'^[A-Z0-9]{4,}\+[A-Z0-9]{2,}').hasMatch(x);
      String firstOf(String? Function(Placemark) f) => places
          .map((e) => clean(f(e)))
          .firstWhere((x) => x.isNotEmpty && !plusCode(x), orElse: () => '');
      final state = firstOf((e) => e.administrativeArea);
      final district = firstOf((e) => e.subAdministrativeArea);
      final pin = firstOf((e) => e.postalCode);
      final low = <String>{
        state.toLowerCase(),
        district.toLowerCase(),
        pin.toLowerCase(),
        'india',
      };
      // City: the town itself (e.g. Phagwara), not the district (Kapurthala).
      var city = firstOf((e) => e.locality);
      if (city.isEmpty) {
        city = places
            .map((e) => clean(e.name))
            .firstWhere(
              (x) =>
                  x.isNotEmpty &&
                  !plusCode(x) &&
                  !RegExp(r'\d').hasMatch(x) &&
                  !low.contains(x.toLowerCase()),
              orElse: () => district,
            );
      }
      low.add(city.toLowerCase());
      // House / street / area, without repeats and without the city itself.
      final parts = <String>[];
      final spare = <String>[]; // other place names, for the landmark
      for (final e in places) {
        for (final v in [
          e.name,
          e.subThoroughfare,
          e.street,
          e.thoroughfare,
          e.subLocality,
        ]) {
          final x = clean(v);
          if (x.isEmpty || plusCode(x) || low.contains(x.toLowerCase())) {
            continue;
          }
          final lx = x.toLowerCase();
          if (parts.any((y) => y.toLowerCase().contains(lx))) continue;
          if (parts.length >= 3) {
            if (!spare.any((y) => y.toLowerCase() == lx)) spare.add(x);
            continue;
          }
          parts.removeWhere((y) => lx.contains(y.toLowerCase()));
          parts.add(x);
        }
      }
      // Landmark: the area / known place nearby that is not in line 1.
      final landmark =
          [
            ...places.map((e) => clean(e.subLocality)),
            ...spare,
            ...places.map((e) => clean(e.name)),
          ].firstWhere(
            (x) =>
                x.isNotEmpty &&
                !plusCode(x) &&
                !low.contains(x.toLowerCase()) &&
                !parts.any((y) => y.toLowerCase() == x.toLowerCase()),
            orElse: () => '',
          );
      setState(() {
        if (parts.isNotEmpty) _line1.text = parts.join(', ');
        if (landmark.isNotEmpty) {
          _landmark.text = landmark;
        } else if (district.isNotEmpty &&
            district.toLowerCase() != city.toLowerCase() &&
            _landmark.text.trim().isEmpty) {
          _landmark.text = '$district ${t.districtWord}';
        }
        if (city.isNotEmpty) _city.text = city;
        if (state.isNotEmpty) _state.text = state;
        if (RegExp(r'^\d{6}$').hasMatch(pin)) _pincode.text = pin;
      });
      _snack(t.locationFilled);
    } catch (_) {
      if (mounted) _snack(t.locationFailed);
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  Widget _locationButton() {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: AppColors.tint,
        borderRadius: BorderRadius.circular(14),
        child: InkWell(
          onTap: _locating ? null : _useMyLocation,
          borderRadius: BorderRadius.circular(14),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: AppColors.primary.withValues(alpha: 0.35),
              ),
            ),
            child: Row(
              children: [
                SizedBox(
                  width: 24,
                  height: 24,
                  child: _locating
                      ? const Padding(
                          padding: EdgeInsets.all(2),
                          child: CircularProgressIndicator(strokeWidth: 2.4),
                        )
                      : const Icon(
                          Icons.my_location_rounded,
                          color: AppColors.primary,
                        ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _locating
                            ? context.l10n.locating
                            : context.l10n.useMyLocation,
                        style: const TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w800,
                          color: AppColors.primary,
                        ),
                      ),
                      Text(
                        context.l10n.useMyLocationSub,
                        style: TextStyle(
                          fontSize: 12,
                          color: AppColors.textGrey,
                        ),
                      ),
                    ],
                  ),
                ),
                const Icon(Icons.chevron_right, color: AppColors.primary),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _labelBtn(String value, String text, IconData icon) {
    final active = _label == value;
    return Expanded(
      child: InkWell(
        onTap: () => setState(() => _label = value),
        borderRadius: BorderRadius.circular(10),
        child: Container(
          margin: const EdgeInsets.only(right: 8),
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: active ? AppColors.tint : AppColors.surface,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: active ? AppColors.primary : AppColors.border,
              width: active ? 1.5 : 1,
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 18,
                color: active ? AppColors.primary : AppColors.textGrey,
              ),
              const SizedBox(width: 4),
              Text(
                text,
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                  color: active ? AppColors.primary : AppColors.textDark,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _field(
    String label,
    TextEditingController c, {
    TextInputType? keyboard,
    int? maxLength,
    TextCapitalization caps = TextCapitalization.words,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(fontSize: 12)),
          const SizedBox(height: 4),
          TextField(
            controller: c,
            keyboardType: keyboard,
            maxLength: maxLength,
            textCapitalization: caps,
            decoration: const InputDecoration(counterText: ''),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final lockedDefault = widget.first || (widget.a?.isDefault ?? false);
    return Padding(
      padding: EdgeInsets.fromLTRB(
        16,
        16,
        16,
        16 + MediaQuery.of(context).viewInsets.bottom,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              widget.a == null
                  ? context.l10n.addAddress
                  : context.l10n.editAddress,
              style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                _labelBtn(
                  'home',
                  context.l10n.addressHome,
                  Icons.home_outlined,
                ),
                _labelBtn('work', context.l10n.addressWork, Icons.work_outline),
                _labelBtn(
                  'other',
                  context.l10n.addressOther,
                  Icons.location_on_outlined,
                ),
              ],
            ),
            const SizedBox(height: 12),
            _locationButton(),
            if (_label == 'other')
              _field(context.l10n.addressNameField, _name, maxLength: 60),
            _field(
              context.l10n.addressLineField,
              _line1,
              maxLength: 200,
              caps: TextCapitalization.sentences,
            ),
            _field(context.l10n.landmark, _landmark, maxLength: 120),
            Row(
              children: [
                Expanded(
                  child: _field(context.l10n.cityReq, _city, maxLength: 100),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: _field(
                    context.l10n.pinCode,
                    _pincode,
                    keyboard: TextInputType.number,
                    maxLength: 6,
                    caps: TextCapitalization.none,
                  ),
                ),
              ],
            ),
            _field(context.l10n.state, _state, maxLength: 100),
            CheckboxListTile(
              value: _isDefault,
              onChanged: lockedDefault
                  ? null
                  : (v) => setState(() => _isDefault = v ?? false),
              contentPadding: EdgeInsets.zero,
              controlAffinity: ListTileControlAffinity.leading,
              title: Text(
                context.l10n.makeDefaultAddress,
                style: TextStyle(fontSize: 14),
              ),
            ),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Text(
                  _error!,
                  style: const TextStyle(
                    color: AppColors.red,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            GradientButton(
              label: _saving ? context.l10n.saving : context.l10n.saveAddress,
              icon: Icons.check,
              height: 48,
              onTap: _saving ? () {} : _save,
            ),
          ],
        ),
      ),
    );
  }
}
