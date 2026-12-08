import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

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

  @override
  void initState() {
    super.initState();
    final count = _draft.seats.isEmpty ? 2 : _draft.seats.length;
    if (_draft.passengers.length != count) {
      _draft.passengers = List.generate(count, (i) {
        if (i == 0) return Passenger(name: 'Prince Raj', age: 23, gender: 'Male');
        if (i == 1) return Passenger(name: 'Rohit Kumar', age: 22, gender: 'Male');
        return Passenger(name: 'Passenger ${i + 1}', age: 24, gender: 'Male');
      });
    }
    _nameCtrls = _draft.passengers
        .map((p) => TextEditingController(text: p.name))
        .toList();
    _ageCtrls = _draft.passengers
        .map((p) => TextEditingController(text: p.age.toString()))
        .toList();
    _genders = _draft.passengers.map((p) => p.gender).toList();
    _mobileCtrl = TextEditingController(text: _draft.mobile);
    _emailCtrl = TextEditingController(text: _draft.email);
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

  void _saveAndContinue() {
    for (var i = 0; i < _draft.passengers.length; i++) {
      _draft.passengers[i].name = _nameCtrls[i].text.trim().isEmpty
          ? 'Passenger ${i + 1}'
          : _nameCtrls[i].text.trim();
      _draft.passengers[i].age = int.tryParse(_ageCtrls[i].text.trim()) ?? 23;
      _draft.passengers[i].gender = _genders[i];
    }
    _draft.mobile = _mobileCtrl.text.trim();
    _draft.email = _emailCtrl.text.trim();
    Navigator.pushNamed(context, '/summary');
  }

  @override
  Widget build(BuildContext context) {
    final bus = _draft.bus ?? DummyData.buses.first;
    final bStop = _draft.boardingPoint ?? DummyData.boardingPoints[_draft.boardingIndex.clamp(0, DummyData.boardingPoints.length - 1)];
    final dStop = _draft.droppingPoint ?? DummyData.droppingPoints[_draft.droppingIndex.clamp(0, DummyData.droppingPoints.length - 1)];
    final fare = bus.price * _draft.seats.length + BookingDraft.convenienceFee;

    return HeaderScaffold(
      title: 'Passenger Details',
      subtitle: 'Enter passenger and contact information',
      headerHeight: 190,
      bottomBar: BottomPriceBar(
        amount: rupee(fare),
        label: 'Total Fare',
        middle: GestureDetector(
          onTap: _saveAndContinue,
          child: const FittedBox(
            fit: BoxFit.scaleDown,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.info_outline, size: 17, color: AppColors.primary),
                SizedBox(width: 4),
                Text('Fare Details',
                    style: TextStyle(
                        color: AppColors.primary,
                        fontWeight: FontWeight.w700,
                        fontSize: 13)),
              ],
            ),
          ),
        ),
        buttonText: 'Continue to Payment',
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
                    label: 'Seats',
                    value: _draft.seats.join(', ')),
                InfoItem(
                    icon: Icons.location_on_outlined,
                    label: 'Boarding',
                    value: bStop.name,
                    extra: bStop.time,
                    valueSize: 13.5),
                InfoItem(
                    icon: Icons.location_on,
                    iconColor: AppColors.red,
                    label: 'Dropping',
                    value: dStop.name,
                    extra: dStop.time,
                    valueSize: 13.5),
              ]),
            ],
          ),
        ),
        SectionCard(
          title: 'Passenger Details (${_draft.passengers.length})',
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
                        const Icon(Icons.person_outline,
                            size: 18, color: AppColors.primary),
                        const SizedBox(width: 6),
                        Text('Passenger ${i + 1}',
                            style: const TextStyle(
                                fontWeight: FontWeight.w800, fontSize: 15)),
                        const Spacer(),
                        if (i == 0) const Pill('Primary'),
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
                              const Text('Full Name *',
                                  style: TextStyle(fontSize: 12)),
                              const SizedBox(height: 4),
                              TextField(controller: _nameCtrls[i]),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          flex: 2,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('Age *',
                                  style: TextStyle(fontSize: 12)),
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
                    const Text('Gender *', style: TextStyle(fontSize: 12)),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        _genderBtn(i, 'Male', Icons.male),
                        const SizedBox(width: 8),
                        _genderBtn(i, 'Female', Icons.female),
                      ],
                    ),
                  ],
                ),
              );
            }),
          ),
        ),
        SectionCard(
          title: 'Contact Information',
          icon: Icons.call_outlined,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Mobile Number *', style: TextStyle(fontSize: 12)),
              const SizedBox(height: 4),
              TextField(
                controller: _mobileCtrl,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(prefixText: '🇮🇳 +91  '),
              ),
              const SizedBox(height: 10),
              const Text('Email (for booking confirmation)',
                  style: TextStyle(fontSize: 12)),
              const SizedBox(height: 4),
              TextField(
                controller: _emailCtrl,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(
                    prefixIcon: Icon(Icons.email_outlined, size: 19)),
              ),
            ],
          ),
        ),
        SectionCard(
          title: 'Booking Options',
          icon: Icons.settings_outlined,
          child: Column(
            children: [
              CheckboxListTile(
                value: _whatsapp,
                onChanged: (v) => setState(() => _whatsapp = v!),
                contentPadding: EdgeInsets.zero,
                controlAffinity: ListTileControlAffinity.leading,
                title: const Text('Send booking details on WhatsApp',
                    style: TextStyle(fontSize: 14)),
              ),
              CheckboxListTile(
                value: _gst,
                onChanged: (v) => setState(() => _gst = v!),
                contentPadding: EdgeInsets.zero,
                controlAffinity: ListTileControlAffinity.leading,
                title: const Text('I need GST invoice (Business travel)',
                    style: TextStyle(fontSize: 14)),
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
              Icon(icon,
                  size: 18,
                  color: active ? AppColors.primary : AppColors.textGrey),
              const SizedBox(width: 4),
              Text(label,
                  style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: active ? AppColors.primary : AppColors.textDark)),
            ],
          ),
        ),
      ),
    );
  }
}
