import 'package:flutter/material.dart';

import '../../../../core/network/account_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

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
      _toast('You can save up to ${AccountApi.addressLimit} addresses.');
      return;
    }
    final saved = await showAddressForm(context, a, first: (_list?.isEmpty ?? true));
    if (saved != null && mounted) {
      _toast(a == null ? 'Address saved' : 'Address updated');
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
        _toast('${a.title} is now your default address');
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
        title: const Text('Remove address?'),
        content: Text('${a.title} (${a.line1}) will be removed from your saved addresses.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Keep')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: TextButton.styleFrom(foregroundColor: AppColors.red),
            child: const Text('Remove'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await _api.deleteAddress(a.id);
      if (!mounted) return;
      _toast('Address removed');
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
      title: 'Saved Addresses',
      subtitle: 'Your usual boarding & dropping locations',
      headerHeight: 180,
      bottomBar: Container(
        color: Colors.white,
        padding: EdgeInsets.fromLTRB(16, 10, 16, 12 + MediaQuery.of(context).padding.bottom),
        child: GradientButton(
          label: 'Add Address',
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
                const Icon(Icons.cloud_off_outlined, size: 40, color: AppColors.textGrey),
                const SizedBox(height: 8),
                Text(_error!, textAlign: TextAlign.center),
                TextButton.icon(
                  onPressed: _load,
                  icon: const Icon(Icons.refresh),
                  label: const Text('Try again'),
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
          const AppCard(
            child: Column(
              children: [
                Icon(Icons.location_on_outlined, size: 40, color: AppColors.textGrey),
                SizedBox(height: 8),
                Text(
                  'No saved addresses yet. Add your home, office or hostel to find nearby boarding points faster.',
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
                              child: Text(a.title,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800)),
                            ),
                            if (a.isDefault) ...[
                              const SizedBox(width: 6),
                              const Pill('Default'),
                            ],
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text(a.line1, style: const TextStyle(fontSize: 13)),
                        Text(a.details,
                            style: const TextStyle(fontSize: 12, color: AppColors.textGrey)),
                        if (!a.isDefault)
                          TextButton(
                            onPressed: () => _makeDefault(a),
                            style: TextButton.styleFrom(
                              padding: EdgeInsets.zero,
                              minimumSize: const Size(0, 32),
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            ),
                            child: const Text('Set as default', style: TextStyle(fontSize: 12.5)),
                          )
                        else
                          const SizedBox(height: 6),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => _edit(a),
                    icon: const Icon(Icons.edit_outlined, color: AppColors.primary),
                  ),
                  IconButton(
                    onPressed: () => _delete(a),
                    icon: const Icon(Icons.delete_outline, color: AppColors.red),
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
Future<SavedAddress?> showAddressForm(BuildContext context, SavedAddress? a, {bool first = false}) =>
    showModalBottomSheet<SavedAddress>(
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
      err = 'Give this address a name, e.g. Hostel';
    } else if (_line1.text.trim().length < 3) {
      err = 'Enter the address (house / street / area)';
    } else if (_city.text.trim().length < 2) {
      err = 'Enter the city';
    } else if (pin.isNotEmpty && !RegExp(r'^[1-9]\d{5}$').hasMatch(pin)) {
      err = 'PIN code must be 6 digits';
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
            color: active ? AppColors.tint : Colors.white,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: active ? AppColors.primary : AppColors.border,
              width: active ? 1.5 : 1,
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 18, color: active ? AppColors.primary : AppColors.textGrey),
              const SizedBox(width: 4),
              Text(text,
                  style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: active ? AppColors.primary : AppColors.textDark)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _field(String label, TextEditingController c,
      {TextInputType? keyboard, int? maxLength, TextCapitalization caps = TextCapitalization.words}) {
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
      padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + MediaQuery.of(context).viewInsets.bottom),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(widget.a == null ? 'Add Address' : 'Edit Address',
                style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
            const SizedBox(height: 12),
            Row(
              children: [
                _labelBtn('home', 'Home', Icons.home_outlined),
                _labelBtn('work', 'Work', Icons.work_outline),
                _labelBtn('other', 'Other', Icons.location_on_outlined),
              ],
            ),
            const SizedBox(height: 12),
            if (_label == 'other') _field('Address name *  (e.g. Hostel)', _name, maxLength: 60),
            _field('House / Street / Area *', _line1, maxLength: 200, caps: TextCapitalization.sentences),
            _field('Landmark', _landmark, maxLength: 120),
            Row(
              children: [
                Expanded(child: _field('City *', _city, maxLength: 100)),
                const SizedBox(width: 8),
                Expanded(
                  child: _field('PIN code', _pincode,
                      keyboard: TextInputType.number, maxLength: 6, caps: TextCapitalization.none),
                ),
              ],
            ),
            _field('State', _state, maxLength: 100),
            CheckboxListTile(
              value: _isDefault,
              onChanged: lockedDefault ? null : (v) => setState(() => _isDefault = v ?? false),
              contentPadding: EdgeInsets.zero,
              controlAffinity: ListTileControlAffinity.leading,
              title: const Text('Make this my default address', style: TextStyle(fontSize: 14)),
            ),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Text(_error!,
                    style: const TextStyle(color: AppColors.red, fontWeight: FontWeight.w700)),
              ),
            GradientButton(
              label: _saving ? 'Saving...' : 'Save Address',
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
