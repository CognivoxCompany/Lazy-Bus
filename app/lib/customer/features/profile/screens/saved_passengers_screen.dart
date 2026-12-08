import 'package:flutter/material.dart';

import '../../../../core/network/account_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

/// Profile → Saved Passengers: frequent travellers to fill Passenger Details.
class SavedPassengersScreen extends StatefulWidget {
  const SavedPassengersScreen({super.key});

  @override
  State<SavedPassengersScreen> createState() => _SavedPassengersScreenState();
}

class _SavedPassengersScreenState extends State<SavedPassengersScreen> {
  final _api = AccountApi.instance;
  List<SavedPassenger>? _list;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _error = null);
    try {
      final list = await _api.passengers();
      if (mounted) setState(() => _list = list);
    } catch (e) {
      if (mounted) setState(() => _error = '$e');
    }
  }

  void _toast(String msg) => ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(msg)));

  Future<void> _edit([SavedPassenger? p]) async {
    if (p == null && (_list?.length ?? 0) >= AccountApi.passengerLimit) {
      _toast('You can save up to ${AccountApi.passengerLimit} passengers.');
      return;
    }
    final saved = await showPassengerForm(context, p);
    if (saved != null && mounted) {
      _toast(p == null ? 'Passenger saved' : 'Passenger updated');
      _load();
    }
  }

  Future<void> _delete(SavedPassenger p) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Remove passenger?'),
        content: Text('${p.name} will be removed from your saved passengers.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Keep'),
          ),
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
      await _api.deletePassenger(p.id);
      if (!mounted) return;
      setState(() => _list?.removeWhere((x) => x.id == p.id));
      _toast('Passenger removed');
    } catch (e) {
      if (mounted) _toast('$e');
    }
  }

  @override
  Widget build(BuildContext context) {
    final list = _list;
    return HeaderScaffold(
      title: 'Saved Passengers',
      subtitle: 'Manage frequent travellers for faster booking',
      headerHeight: 180,
      bottomBar: Container(
        color: Colors.white,
        padding: EdgeInsets.fromLTRB(
          16,
          10,
          16,
          12 + MediaQuery.of(context).padding.bottom,
        ),
        child: GradientButton(
          label: 'Add Passenger',
          icon: Icons.person_add_alt_1_outlined,
          height: 48,
          onTap: () => _edit(),
        ),
      ),
      children: [
        if (_error != null)
          AppCard(
            child: Column(
              children: [
                const Icon(
                  Icons.cloud_off_outlined,
                  size: 40,
                  color: AppColors.textGrey,
                ),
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
                Icon(
                  Icons.groups_outlined,
                  size: 40,
                  color: AppColors.textGrey,
                ),
                SizedBox(height: 8),
                Text(
                  'No saved passengers yet. Add family and friends you travel with to fill their details in one tap.',
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          )
        else
          ...list.map(
            (p) => AppCard(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 22,
                    backgroundColor: AppColors.tint,
                    child: Icon(
                      p.gender == 'female' ? Icons.face_3 : Icons.person,
                      color: AppColors.primary,
                    ),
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
                                p.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 15.5,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                            if (p.isSelf) ...[
                              const SizedBox(width: 6),
                              const Pill('Me'),
                            ],
                          ],
                        ),
                        Text(
                          '${p.genderLabel} • ${p.age} years',
                          style: const TextStyle(
                            fontSize: 12.5,
                            color: AppColors.textGrey,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => _edit(p),
                    icon: const Icon(
                      Icons.edit_outlined,
                      color: AppColors.primary,
                    ),
                  ),
                  IconButton(
                    onPressed: () => _delete(p),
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

/// Add / edit a saved passenger. Returns the saved passenger, or null.
Future<SavedPassenger?> showPassengerForm(
  BuildContext context,
  SavedPassenger? p,
) => showModalBottomSheet<SavedPassenger>(
  context: context,
  isScrollControlled: true,
  shape: const RoundedRectangleBorder(
    borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
  ),
  builder: (_) => _PassengerForm(p),
);

class _PassengerForm extends StatefulWidget {
  final SavedPassenger? p;
  const _PassengerForm(this.p);

  @override
  State<_PassengerForm> createState() => _PassengerFormState();
}

class _PassengerFormState extends State<_PassengerForm> {
  late final _name = TextEditingController(text: widget.p?.name ?? '');
  late final _age = TextEditingController(
    text: widget.p == null ? '' : '${widget.p!.age}',
  );
  late String _gender = widget.p?.gender ?? 'male';
  late bool _isSelf = widget.p?.isSelf ?? false;
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    _age.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final name = _name.text.trim();
    final age = int.tryParse(_age.text.trim());
    if (name.length < 2) {
      setState(() => _error = 'Enter the full name');
      return;
    }
    if (age == null || age < 1 || age > 120) {
      setState(() => _error = 'Enter a valid age');
      return;
    }
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final saved = await AccountApi.instance.savePassenger(
        id: widget.p?.id ?? '',
        name: name,
        age: age,
        gender: _gender,
        isSelf: _isSelf,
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

  Widget _genderBtn(String value, String label, IconData icon) {
    final active = _gender == value;
    return Expanded(
      child: InkWell(
        onTap: () => setState(() => _gender = value),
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
              Icon(
                icon,
                size: 18,
                color: active ? AppColors.primary : AppColors.textGrey,
              ),
              const SizedBox(width: 4),
              Text(
                label,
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

  @override
  Widget build(BuildContext context) {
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
              widget.p == null ? 'Add Passenger' : 'Edit Passenger',
              style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  flex: 5,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Full Name *', style: TextStyle(fontSize: 12)),
                      const SizedBox(height: 4),
                      TextField(
                        controller: _name,
                        textCapitalization: TextCapitalization.words,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  flex: 2,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Age *', style: TextStyle(fontSize: 12)),
                      const SizedBox(height: 4),
                      TextField(
                        controller: _age,
                        keyboardType: TextInputType.number,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            const Text('Gender *', style: TextStyle(fontSize: 12)),
            const SizedBox(height: 4),
            Row(
              children: [
                _genderBtn('male', 'Male', Icons.male),
                _genderBtn('female', 'Female', Icons.female),
                _genderBtn('other', 'Other', Icons.person_outline),
              ],
            ),
            CheckboxListTile(
              value: _isSelf,
              onChanged: (v) => setState(() => _isSelf = v ?? false),
              contentPadding: EdgeInsets.zero,
              controlAffinity: ListTileControlAffinity.leading,
              title: const Text('This is me', style: TextStyle(fontSize: 14)),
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
              label: _saving ? 'Saving...' : 'Save Passenger',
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
