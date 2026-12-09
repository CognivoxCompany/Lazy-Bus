import 'package:flutter/material.dart';

import '../../../../core/auth/session.dart';
import '../../../../core/network/account_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class PassengerDetailsScreen extends StatefulWidget {
  const PassengerDetailsScreen({super.key});

  @override
  State<PassengerDetailsScreen> createState() => _PassengerDetailsScreenState();
}

class _PassengerDetailsScreenState extends State<PassengerDetailsScreen> {
  final _draft = BookingDraft.instance;
  late List<TextEditingController> _nameCtrls;
  late List<TextEditingController> _ageCtrls;
  late List<String> _genders;
  late TextEditingController _mobileCtrl;
  late TextEditingController _emailCtrl;
  bool _whatsapp = true;
  bool _gst = false;
  bool _saveNew = true;
  List<SavedPassenger> _saved = const [];

  @override
  void initState() {
    super.initState();
    _loadSaved();
    final count = _draft.seats.isEmpty ? 1 : _draft.seats.length;
    if (_draft.passengers.length != count) {
      final old = _draft.passengers;
      _draft.passengers = List.generate(count, (i) {
        if (i < old.length) return old[i];
        return i == 0 ? _me() : Passenger();
      });
    }
    _nameCtrls = _draft.passengers
        .map((p) => TextEditingController(text: p.name))
        .toList();
    _ageCtrls = _draft.passengers
        .map((p) => TextEditingController(text: p.age > 0 ? '${p.age}' : ''))
        .toList();
    _genders = _draft.passengers.map((p) => p.gender).toList();
    final session = Session.instance;
    _mobileCtrl = TextEditingController(
      text: _draft.mobile.isNotEmpty
          ? _draft.mobile
          : _tenDigits(session.phone),
    );
    _emailCtrl = TextEditingController(
      text: _draft.email.isNotEmpty ? _draft.email : session.email,
    );
    _whatsapp = _draft.whatsappUpdates;
  }

  /// Passenger 1 prefilled from the signed-in profile.
  Passenger _me() {
    final u = Session.instance.user ?? const {};
    final name = Session.instance.isLoggedIn
        ? Session.instance.displayName
        : '';
    final dob = DateTime.tryParse('${u['dateOfBirth'] ?? ''}');
    var age = 0;
    if (dob != null) {
      final now = DateTime.now();
      age = now.year - dob.year;
      if (now.month < dob.month ||
          (now.month == dob.month && now.day < dob.day)) {
        age--;
      }
    }
    return Passenger(
      name: name == 'Traveller' ? '' : name,
      age: age.clamp(0, 120),
      gender: switch (u['gender']) {
        'female' => 'Female',
        'other' => 'Other',
        _ => 'Male',
      },
    );
  }

  static String _tenDigits(String phone) {
    final d = phone.replaceAll(RegExp(r'\D'), '');
    return d.length > 10 ? d.substring(d.length - 10) : d;
  }

  @override
  void dispose() {
    for (final c in _nameCtrls) {
      c.dispose();
    }
    for (final c in _ageCtrls) {
      c.dispose();
    }
    _mobileCtrl.dispose();
    _emailCtrl.dispose();
    super.dispose();
  }

  String? _validate() {
    for (var i = 0; i < _draft.passengers.length; i++) {
      final name = _nameCtrls[i].text.trim();
      if (name.length < 2) return context.l10n.errPassengerName('${i + 1}');
      final age = int.tryParse(_ageCtrls[i].text.trim());
      if (age == null || age < 1 || age > 120) {
        return context.l10n.errPassengerAge('${i + 1}');
      }
    }
    if (_tenDigits(_mobileCtrl.text).length != 10) {
      return context.l10n.errValidMobile;
    }
    final email = _emailCtrl.text.trim();
    if (email.isNotEmpty &&
        !RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$').hasMatch(email)) {
      return context.l10n.errValidEmail;
    }
    return null;
  }

  Future<void> _loadSaved() async {
    if (!Session.instance.isLoggedIn) return;
    try {
      final list = await AccountApi.instance.passengers();
      if (mounted) setState(() => _saved = list);
    } catch (_) {
      // Picker just stays hidden.
    }
  }

  /// Fills passenger [i] from a saved traveller.
  Future<void> _pickSaved(int i) async {
    final used = {
      for (var k = 0; k < _nameCtrls.length; k++)
        if (k != i) _nameCtrls[k].text.trim().toLowerCase(),
    };
    final p = await showModalBottomSheet<SavedPassenger>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => ConstrainedBox(
        constraints: BoxConstraints(
          maxHeight: MediaQuery.of(ctx).size.height * 0.7,
        ),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                context.l10n.savedTravellers,
                style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              Flexible(
                child: ListView(
                  shrinkWrap: true,
                  children: _saved.map((s) {
                    final taken = used.contains(s.name.toLowerCase());
                    return ListTile(
                      enabled: !taken,
                      contentPadding: EdgeInsets.zero,
                      leading: CircleAvatar(
                        backgroundColor: AppColors.tint,
                        child: Icon(
                          s.gender == 'female' ? Icons.face_3 : Icons.person,
                          color: AppColors.primary,
                        ),
                      ),
                      title: Text(
                        s.isSelf ? context.l10n.nameMe(s.name) : s.name,
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text(
                        taken
                            ? context.l10n.alreadyAdded
                            : context.l10n.genderAgeYears(genderName(s.genderLabel), '${s.age}'),
                      ),
                      onTap: () => Navigator.pop(ctx, s),
                    );
                  }).toList(),
                ),
              ),
            ],
          ),
        ),
      ),
    );
    if (p == null) return;
    setState(() {
      _nameCtrls[i].text = p.name;
      _ageCtrls[i].text = '${p.age}';
      _genders[i] = p.genderLabel;
    });
  }

  /// New names typed here are added to Saved Passengers (up to the limit).
  void _rememberNew() {
    if (!_saveNew || !Session.instance.isLoggedIn) return;
    final known = {for (final s in _saved) s.name.trim().toLowerCase()};
    var room = AccountApi.passengerLimit - _saved.length;
    for (final p in _draft.passengers) {
      final key = p.name.trim().toLowerCase();
      if (room <= 0 || known.contains(key)) continue;
      known.add(key);
      room--;
      AccountApi.instance
          .savePassenger(name: p.name, age: p.age, gender: p.gender)
          .then<void>((s) => _saved = [..._saved, s], onError: (_) {});
    }
  }

  void _saveAndContinue() {
    if (_draft.seats.isEmpty) {
      Navigator.pushNamed(context, '/seats');
      return;
    }
    final error = _validate();
    if (error != null) {
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(error)));
      return;
    }
    for (var i = 0; i < _draft.passengers.length; i++) {
      _draft.passengers[i].name = _nameCtrls[i].text.trim();
      _draft.passengers[i].age = int.parse(_ageCtrls[i].text.trim());
      _draft.passengers[i].gender = _genders[i];
    }
    _draft.mobile = _tenDigits(_mobileCtrl.text);
    _draft.email = _emailCtrl.text.trim();
    _draft.whatsappUpdates = _whatsapp;
    _rememberNew();
    Navigator.pushNamed(context, '/summary');
  }

  @override
  Widget build(BuildContext context) {
    final bus = _draft.bus ?? DummyData.buses.first;
    final bStop =
        _draft.boardingPoint ??
        DummyData.boardingPoints[_draft.boardingIndex.clamp(
          0,
          DummyData.boardingPoints.length - 1,
        )];
    final dStop =
        _draft.droppingPoint ??
        DummyData.droppingPoints[_draft.droppingIndex.clamp(
          0,
          DummyData.droppingPoints.length - 1,
        )];

    return HeaderScaffold(
      title: context.l10n.passengerDetails,
      subtitle: context.l10n.passengerDetailsSubtitle,
      headerHeight: 190,
      bottomBar: BottomPriceBar(
        amount: money(_draft.total),
        label: context.l10n.totalFare,
        labelOnTop: true,
        middle: GestureDetector(
          onTap: _saveAndContinue,
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.info_outline, size: 17, color: AppColors.primary),
                SizedBox(width: 4),
                Text(
                  context.l10n.fareDetails,
                  style: TextStyle(
                    color: AppColors.primary,
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                  ),
                ),
              ],
            ),
          ),
        ),
        buttonText: context.l10n.continueToPayment,
        onTap: _saveAndContinue,
      ),
      children: [
        AppCard(
          child: Column(
            children: [
              OperatorHeader.bus(bus),
              const SizedBox(height: 12),
              TimeRow.bus(bus),
              const Divider(height: 22),
              InfoStrip([
                InfoItem(
                  icon: Icons.event_seat_outlined,
                  label: context.l10n.seats,
                  value: _draft.seats.join(', '),
                ),
                InfoItem(
                  icon: Icons.location_on_outlined,
                  label: context.l10n.boarding,
                  value: bStop.name,
                  extra: bStop.time,
                  valueSize: 13.5,
                ),
                InfoItem(
                  icon: Icons.location_on,
                  iconColor: AppColors.red,
                  label: context.l10n.dropping,
                  value: dStop.name,
                  extra: dStop.time,
                  valueSize: 13.5,
                ),
              ]),
            ],
          ),
        ),
        SectionCard(
          title: context.l10n.passengerDetailsCount('${_draft.passengers.length}'),
          icon: Icons.groups_outlined,
          child: Column(
            children: List.generate(_draft.passengers.length, (i) {
              return Padding(
                padding: EdgeInsets.only(top: i == 0 ? 4 : 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(
                          Icons.person_outline,
                          size: 18,
                          color: AppColors.primary,
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            i < _draft.seats.length
                                ? context.l10n.passengerNSeat('${i + 1}', _draft.seats[i])
                                : context.l10n.passengerN('${i + 1}'),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 15,
                            ),
                          ),
                        ),
                        if (_saved.isNotEmpty)
                          InkWell(
                            onTap: () => _pickSaved(i),
                            borderRadius: BorderRadius.circular(8),
                            child: Padding(
                              padding: EdgeInsets.symmetric(
                                horizontal: 6,
                                vertical: 4,
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    Icons.bookmark_outline,
                                    size: 16,
                                    color: AppColors.primary,
                                  ),
                                  SizedBox(width: 2),
                                  Text(
                                    context.l10n.saved,
                                    style: TextStyle(
                                      color: AppColors.primary,
                                      fontWeight: FontWeight.w700,
                                      fontSize: 12.5,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        if (i == 0) Pill(context.l10n.primary),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          flex: 5,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                context.l10n.fullNameReq,
                                style: TextStyle(fontSize: 12),
                              ),
                              const SizedBox(height: 4),
                              TextField(
                                controller: _nameCtrls[i],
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
                              Text(
                                context.l10n.ageReq,
                                style: TextStyle(fontSize: 12),
                              ),
                              const SizedBox(height: 4),
                              TextField(
                                controller: _ageCtrls[i],
                                keyboardType: TextInputType.number,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(context.l10n.genderReq, style: TextStyle(fontSize: 12)),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        _genderBtn(i, 'Male', Icons.male),
                        const SizedBox(width: 8),
                        _genderBtn(i, 'Female', Icons.female),
                        const SizedBox(width: 8),
                        _genderBtn(i, 'Other', Icons.person_outline),
                      ],
                    ),
                  ],
                ),
              );
            }),
          ),
        ),
        SectionCard(
          title: context.l10n.contactInformation,
          icon: Icons.call_outlined,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(context.l10n.mobileNumberReq, style: TextStyle(fontSize: 12)),
              const SizedBox(height: 4),
              TextField(
                controller: _mobileCtrl,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(prefixText: '🇮🇳 +91  '),
              ),
              const SizedBox(height: 10),
              Text(
                context.l10n.emailForConfirmation,
                style: TextStyle(fontSize: 12),
              ),
              const SizedBox(height: 4),
              TextField(
                controller: _emailCtrl,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.email_outlined, size: 19),
                ),
              ),
            ],
          ),
        ),
        SectionCard(
          title: context.l10n.bookingOptions,
          icon: Icons.settings_outlined,
          child: Column(
            children: [
              CheckboxListTile(
                value: _whatsapp,
                onChanged: (v) => setState(() => _whatsapp = v!),
                contentPadding: EdgeInsets.zero,
                controlAffinity: ListTileControlAffinity.leading,
                title: Text(
                  context.l10n.whatsappDetails,
                  style: TextStyle(fontSize: 14),
                ),
              ),
              CheckboxListTile(
                value: _gst,
                onChanged: (v) => setState(() => _gst = v!),
                contentPadding: EdgeInsets.zero,
                controlAffinity: ListTileControlAffinity.leading,
                title: Text(
                  context.l10n.gstInvoice,
                  style: TextStyle(fontSize: 14),
                ),
              ),
              CheckboxListTile(
                value: _saveNew,
                onChanged: (v) => setState(() => _saveNew = v!),
                contentPadding: EdgeInsets.zero,
                controlAffinity: ListTileControlAffinity.leading,
                title: Text(
                  context.l10n.savePassengersFuture,
                  style: TextStyle(fontSize: 14),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _genderBtn(int index, String label, IconData icon) {
    final active = _genders[index] == label;
    return Expanded(
      child: InkWell(
        onTap: () => setState(() => _genders[index] = label),
        borderRadius: BorderRadius.circular(10),
        child: Container(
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
              Flexible(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    genderName(label),
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: active ? AppColors.primary : AppColors.textDark,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
