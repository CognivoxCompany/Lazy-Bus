import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';

class SeatSelectionScreen extends StatefulWidget {
  const SeatSelectionScreen({super.key});

  @override
  State<SeatSelectionScreen> createState() => _SeatSelectionScreenState();
}

class _SeatSelectionScreenState extends State<SeatSelectionScreen> {
  final _draft = BookingDraft.instance;
  int _deck = 0; // 0 = Lower, 1 = Upper
  final Set<String> _selected = {'4A', '4B'};
  final Set<String> _booked = {'1A', '2B', '2C', '5A', 'U1B', 'U3A'};
  final Set<String> _ladies = {'3A', '3B', 'U2A', 'U2B'};

  @override
  void initState() {
    super.initState();
    if (_draft.seats.isNotEmpty) {
      _selected
        ..clear()
        ..addAll(_draft.seats);
    }
  }

  void _toggleSeat(String id) {
    if (_booked.contains(id)) return;
    setState(() {
      if (_selected.contains(id)) {
        _selected.remove(id);
      } else {
        if (_selected.length >= 6) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Maximum 6 seats can be selected')),
          );
          return;
        }
        _selected.add(id);
      }
      _draft.seats = _selected.toList()..sort();
      _draft.passengerCount =
          _draft.seats.isEmpty ? 1 : _draft.seats.length;
    });
  }

  @override
  Widget build(BuildContext context) {
    final bus = _draft.bus ?? DummyData.buses.first;
    final prefix = _deck == 0 ? '' : 'U';
    final total = _selected.length * bus.price;

    return HeaderScaffold(
      title: 'Select Seats',
      subtitle: '${bus.operator} • ${bus.type}',
      headerHeight: 175,
      bottomBar: BottomPriceBar(
        amount: rupee(total),
        label: 'Total Fare (${_selected.length} Seats)',
        middle: Text(
          _selected.isEmpty
              ? 'No seats selected'
              : 'Seats: ${(_selected.toList()..sort()).join(', ')}',
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
        ),
        buttonText: 'Continue',
        onTap: () {
          if (_selected.isEmpty) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Please select at least 1 seat')),
            );
            return;
          }
          _draft.seats = _selected.toList()..sort();
          _draft.passengerCount = _draft.seats.length;
          Navigator.pushNamed(context, '/boarding');
        },
      ),
      children: [
        // Legend card
        AppCard(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                _legend('Available', Colors.white, AppColors.border),
                const SizedBox(width: 10),
                _legend('Selected', AppColors.orange, AppColors.orange),
                const SizedBox(width: 10),
                _legend('Booked', const Color(0xFFD5DAE5), const Color(0xFFD5DAE5)),
                const SizedBox(width: 10),
                _legend('Ladies', const Color(0xFFFCE4EC), const Color(0xFFE91E63)),
              ],
            ),
          ),
        ),
        // Deck tabs
        Container(
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            color: AppColors.tint,
            borderRadius: BorderRadius.circular(14),
          ),
          child: Row(
            children: [
              _deckTab('Lower Deck', 0),
              _deckTab('Upper Deck', 1),
            ],
          ),
        ),
        // Bus Coach Layout (2+1 Sleeper / Seater)
        AppCard(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('Front',
                      style: TextStyle(
                          fontSize: 12,
                          color: AppColors.textGrey,
                          fontWeight: FontWeight.w700)),
                  Container(
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: AppColors.background,
                      shape: BoxShape.circle,
                      border: Border.all(color: AppColors.border),
                    ),
                    child: const Icon(Icons.sports_soccer,
                        size: 20, color: AppColors.textGrey),
                  ),
                ],
              ),
              const Divider(height: 20),
              ...List.generate(6, (row) {
                final r = row + 1;
                final sA = '$prefix${r}A';
                final sB = '$prefix${r}B';
                final sC = '$prefix${r}C';
                return Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Row(
                    children: [
                      Expanded(child: _seatBox(sA, bus.isSleeper)),
                      const SizedBox(width: 10),
                      Expanded(child: _seatBox(sB, bus.isSleeper)),
                      const SizedBox(width: 34),
                      Expanded(child: _seatBox(sC, bus.isSleeper)),
                    ],
                  ),
                );
              }),
            ],
          ),
        ),
      ],
    );
  }

  Widget _deckTab(String label, int i) {
    final active = _deck == i;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _deck = i),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: active ? AppColors.primary : Colors.transparent,
            borderRadius: BorderRadius.circular(10),
          ),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              color: active ? Colors.white : AppColors.primaryDark,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ),
    );
  }

  Widget _seatBox(String id, bool sleeper) {
    final isSelected = _selected.contains(id);
    final isBooked = _booked.contains(id);
    final isLadies = _ladies.contains(id);

    Color bg = Colors.white;
    Color border = AppColors.border;
    Color textColor = AppColors.textDark;

    if (isBooked) {
      bg = const Color(0xFFE0E5F0);
      border = const Color(0xFFC5CDDF);
      textColor = AppColors.textGrey;
    } else if (isSelected) {
      bg = AppColors.orange;
      border = AppColors.orange;
      textColor = Colors.white;
    } else if (isLadies) {
      bg = const Color(0xFFFCE4EC);
      border = const Color(0xFFE91E63);
      textColor = const Color(0xFFC2185B);
    }

    return InkWell(
      onTap: () => _toggleSeat(id),
      borderRadius: BorderRadius.circular(10),
      child: Container(
        height: sleeper ? 58 : 44,
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: border, width: 1.5),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(id,
                style: TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 13,
                    color: textColor)),
            if (isLadies && !isBooked && !isSelected)
              Text('Ladies',
                  style: TextStyle(fontSize: 9.5, color: textColor)),
          ],
        ),
      ),
    );
  }

  Widget _legend(String label, Color bg, Color border) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 14,
          height: 14,
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(4),
            border: Border.all(color: border, width: 1.4),
          ),
        ),
        const SizedBox(width: 4),
        Text(label, style: const TextStyle(fontSize: 11.5)),
      ],
    );
  }
}
