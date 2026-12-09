import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/city_picker.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class SearchBusesScreen extends StatefulWidget {
  final bool inShell;
  const SearchBusesScreen({super.key, this.inShell = false});

  @override
  State<SearchBusesScreen> createState() => _SearchBusesScreenState();
}

class _SearchBusesScreenState extends State<SearchBusesScreen> {
  final _draft = BookingDraft.instance;
  int _quickOption = 0;

  Future<void> _pickCity(bool isFrom) async {
    final picked = await pickCity(
      context,
      isFrom: isFrom,
      from: isFrom || _draft.from.isEmpty ? null : _draft.from,
    );
    if (picked != null) {
      setState(() {
        if (isFrom) {
          _draft.from = picked;
        } else {
          _draft.to = picked;
        }
      });
    }
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _draft.date,
      firstDate: DateTime(2025),
      lastDate: DateTime(2028),
    );
    if (picked != null) setState(() => _draft.date = picked);
  }

  void _pickPassengers() {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => ListView(
        shrinkWrap: true,
        padding: const EdgeInsets.all(16),
        children: List.generate(6, (i) {
          final count = i + 1;
          return ListTile(
            leading: const Icon(Icons.people_outline, color: AppColors.primary),
            title: Text(
              context.l10n.passengersCount(count),
              style: const TextStyle(fontWeight: FontWeight.w600),
            ),
            trailing: _draft.passengerCount == count
                ? const Icon(Icons.check_circle, color: AppColors.orange)
                : null,
            onTap: () {
              setState(() => _draft.passengerCount = count);
              Navigator.pop(ctx);
            },
          );
        }),
      ),
    );
  }

  String _fmtDate(DateTime d) {
    return prettyDate(apiDate(d));
  }

  @override
  Widget build(BuildContext context) {
    return HeaderScaffold(
      title: context.l10n.searchBuses,
      subtitle: context.l10n.searchSubtitle,
      showBack: !widget.inShell,
      showMenu: widget.inShell,
      children: [
        AppCard(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Stack(
                alignment: Alignment.centerRight,
                children: [
                  Column(
                    children: [
                      _fieldBox(
                        Icons.location_on_outlined,
                        context.l10n.from,
                        _draft.from,
                        () => _pickCity(true),
                      ),
                      const SizedBox(height: 10),
                      _fieldBox(
                        Icons.location_on_outlined,
                        context.l10n.to,
                        _draft.to,
                        () => _pickCity(false),
                      ),
                    ],
                  ),
                  Padding(
                    padding: const EdgeInsets.only(right: 12),
                    child: InkWell(
                      onTap: () => setState(() {
                        final t = _draft.from;
                        _draft.from = _draft.to;
                        _draft.to = t;
                      }),
                      child: Container(
                        width: 42,
                        height: 42,
                        decoration: BoxDecoration(
                          color: AppColors.surface,
                          shape: BoxShape.circle,
                          border: Border.all(color: AppColors.border),
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.primary.withValues(alpha: 0.14),
                              blurRadius: 8,
                            ),
                          ],
                        ),
                        child: const Icon(
                          Icons.swap_vert,
                          color: AppColors.primary,
                          size: 22,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              _fieldBox(
                Icons.calendar_month_outlined,
                context.l10n.journeyDate,
                _fmtDate(_draft.date),
                _pickDate,
              ),
              const SizedBox(height: 10),
              _fieldBox(
                Icons.people_outline,
                context.l10n.passengers,
                context.l10n.passengersCount(_draft.passengerCount),
                _pickPassengers,
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Icon(Icons.bolt_rounded, color: AppColors.orange, size: 22),
                  SizedBox(width: 6),
                  Text(
                    context.l10n.quickOptions,
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  _quickChip(0, context.l10n.today, DateTime.now()),
                  const SizedBox(width: 8),
                  _quickChip(
                    1,
                    context.l10n.tomorrow,
                    DateTime.now().add(const Duration(days: 1)),
                  ),
                  const SizedBox(width: 8),
                  _quickChip(
                    2,
                    context.l10n.thisWeekend,
                    DateTime.now().add(const Duration(days: 3)),
                  ),
                ],
              ),
              const SizedBox(height: 18),
              GradientButton(
                label: context.l10n.searchBuses,
                icon: Icons.search,
                onTap: () {
                  final msg = _draft.from.isEmpty || _draft.to.isEmpty
                      ? context.l10n.pickFromTo
                      : _draft.from == _draft.to
                      ? context.l10n.fromToDifferent
                      : null;
                  if (msg != null) {
                    ScaffoldMessenger.of(context)
                      ..hideCurrentSnackBar()
                      ..showSnackBar(SnackBar(content: Text(msg)));
                    return;
                  }
                  Navigator.pushNamed(context, '/buses');
                },
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        IntrinsicHeight(
          child: Row(
            children: [
              _trust(Icons.verified_user_rounded, context.l10n.trustSafe),
              Container(width: 1, color: AppColors.border),
              _trust(Icons.directions_bus_rounded, context.l10n.trustWideRange),
              Container(width: 1, color: AppColors.border),
              _trust(Icons.discount_rounded, context.l10n.trustBestPrices),
            ],
          ),
        ),
      ],
    );
  }

  Widget _fieldBox(
    IconData icon,
    String label,
    String value,
    VoidCallback onTap,
  ) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: AppColors.background,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppColors.border),
        ),
        child: Row(
          children: [
            Icon(icon, color: AppColors.primaryDark, size: 22),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: TextStyle(fontSize: 12, color: AppColors.textGrey),
                  ),
                  Text(
                    value.isEmpty ? context.l10n.selectCity : value,
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: value.isEmpty
                          ? FontWeight.w600
                          : FontWeight.w800,
                      color: value.isEmpty ? AppColors.textGrey : null,
                    ),
                  ),
                ],
              ),
            ),
            Icon(Icons.keyboard_arrow_down, color: AppColors.textGrey),
          ],
        ),
      ),
    );
  }

  Widget _quickChip(int i, String label, DateTime target) {
    final active = _quickOption == i;
    return Expanded(
      child: InkWell(
        onTap: () => setState(() {
          _quickOption = i;
          _draft.date = target;
        }),
        borderRadius: BorderRadius.circular(22),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 6),
          decoration: BoxDecoration(
            color: active ? AppColors.tint : AppColors.background,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(
              color: active ? AppColors.primary : AppColors.border,
            ),
          ),
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  Icons.calendar_today_outlined,
                  size: 14,
                  color: AppColors.primaryDark,
                ),
                const SizedBox(width: 5),
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _trust(IconData icon, String label) {
    return Expanded(
      child: Column(
        children: [
          Icon(icon, color: AppColors.primary, size: 32),
          const SizedBox(height: 6),
          Text(
            label,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }
}
