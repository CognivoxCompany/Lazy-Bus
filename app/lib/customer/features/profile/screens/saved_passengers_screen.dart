import 'package:flutter/material.dart';

import '../../../../core/network/account_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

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
      _toast(context.l10n.passengerLimit('${AccountApi.passengerLimit}'));
      return;
    }
    final saved = await showPassengerForm(context, p);
    if (saved != null && mounted) {
      _toast(p == null ? context.l10n.passengerSaved : context.l10n.passengerUpdated);
      _load();
    }
  }

  Future<void> _delete(SavedPassenger p) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(context.l10n.removePassengerQ),
        content: Text(context.l10n.removePassengerBody(p.name)),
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
      await _api.deletePassenger(p.id);
      if (!mounted) return;
      setState(() => _list?.removeWhere((x) => x.id == p.id));
      _toast(context.l10n.passengerRemoved);
    } catch (e) {
      if (mounted) _toast('$e');
    }
  }

  @override
  Widget build(BuildContext context) {
    final list = _list;
    return HeaderScaffold(
      title: context.l10n.savedPassengers,
      subtitle: context.l10n.savedPassengersSub,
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
          label: context.l10n.addPassenger,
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
                  Icons.groups_outlined,
                  size: 40,
                  color: AppColors.textGrey,
                ),
                SizedBox(height: 8),
                Text(
                  context.l10n.noSavedPassengers,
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
                              Pill(context.l10n.meBadge),
                            ],
                          ],
                        ),
                        Text(
                          context.l10n.genderAgeYears(genderName(p.genderLabel), '${p.age}'),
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
      setState(() => _error = context.l10n.errFullName);
      return;
    }
    if (age == null || age < 1 || age > 120) {
      setState(() => _error = context.l10n.errValidAge);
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
              widget.p == null ? context.l10n.addPassenger : context.l10n.editPassenger,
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
                      Text(context.l10n.fullNameReq, style: TextStyle(fontSize: 12)),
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
                      Text(context.l10n.ageReq, style: TextStyle(fontSize: 12)),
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
            Text(context.l10n.genderReq, style: TextStyle(fontSize: 12)),
            const SizedBox(height: 4),
            Row(
              children: [
                _genderBtn('male', context.l10n.genderMale, Icons.male),
                _genderBtn('female', context.l10n.genderFemale, Icons.female),
                _genderBtn('other', context.l10n.genderOther, Icons.person_outline),
              ],
            ),
            CheckboxListTile(
              value: _isSelf,
              onChanged: (v) => setState(() => _isSelf = v ?? false),
              contentPadding: EdgeInsets.zero,
              controlAffinity: ListTileControlAffinity.leading,
              title: Text(context.l10n.thisIsMe, style: TextStyle(fontSize: 14)),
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
              label: _saving ? context.l10n.saving : context.l10n.savePassenger,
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
