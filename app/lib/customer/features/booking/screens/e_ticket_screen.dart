import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../bookings/widgets/ticket_tools.dart';
import '../../../../l10n/l10n.dart';

class ETicketScreen extends StatelessWidget {
  final Booking? booking;
  const ETicketScreen({super.key, this.booking});

  @override
  Widget build(BuildContext context) {
    final b = booking ?? DummyData.bookings.first;
    final passengers = b.passengerList.isNotEmpty
        ? b.passengerList
        : [
            Passenger(name: 'Prince Raj', age: 23, gender: 'Male', seatNo: '4A'),
            Passenger(name: 'Rohit Kumar', age: 22, gender: 'Male', seatNo: '4B'),
          ];
    return HeaderScaffold(
      title: context.l10n.eTicket,
      headerHeight: 155,
      headerExtra: Padding(
        padding: EdgeInsets.only(top: 6),
        child: Pill(context.l10n.bookingConfirmedTick,
            color: Colors.white, bg: AppColors.green, fontSize: 13),
      ),
      bottomBar: Container(
        color: AppColors.surface,
        padding: EdgeInsets.fromLTRB(
            12, 10, 12, 12 + MediaQuery.of(context).padding.bottom),
        child: Row(
          children: [
            _miniAction(Icons.share_outlined, context.l10n.share,
                () => shareTicket(context, b)),
            const SizedBox(width: 6),
            _miniAction(Icons.download_outlined, context.l10n.downloadPdf,
                () => downloadTicketPdf(context, b)),
            const SizedBox(width: 6),
            _miniAction(Icons.calendar_today_outlined, context.l10n.addToCalendar,
                () => addTripToCalendar(context, b)),
            const SizedBox(width: 8),
            Expanded(
              flex: 2,
              child: GradientButton(
                label: context.l10n.navMyBookings,
                trailingIcon: Icons.arrow_forward,
                height: 48,
                fontSize: 13.5,
                onTap: () => Navigator.pushNamedAndRemoveUntil(
                    context, '/my-bookings', (_) => false),
              ),
            ),
          ],
        ),
      ),
      children: [
        AppCard(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              OperatorHeader(
                operator: b.operator,
                type: b.type,
                color: b.color,
                trailing: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: AppColors.tint,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Column(
                    children: [
                      Text(context.l10n.bookingIdPnr,
                          style: TextStyle(
                              fontSize: 11, color: AppColors.textGrey)),
                      Text(b.pnr,
                          style: const TextStyle(
                              fontWeight: FontWeight.w900, fontSize: 14)),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 14),
              JourneyRow(b),
              const Divider(height: 22),
              InfoStrip([
                InfoItem(
                    icon: Icons.event_seat_outlined,
                    label: context.l10n.seats,
                    value: b.seats),
                InfoItem(
                    icon: Icons.people_outline,
                    label: context.l10n.passengers,
                    value: '${b.passengers}'),
                InfoItem(
                    icon: Icons.confirmation_number_outlined,
                    label: context.l10n.totalPaid,
                    value: b.total > 0 ? money(b.total) : rupee(b.amount),
                    valueColor: AppColors.green),
              ]),
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 14),
                child: DashedDivider(),
              ),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    flex: 6,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 10, vertical: 6),
                          decoration: BoxDecoration(
                            color: AppColors.tint,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Row(
                            children: [
                              Icon(Icons.person_outline,
                                  size: 18, color: AppColors.primary),
                              SizedBox(width: 6),
                              Flexible(
                                child: Text(context.l10n.passengerDetails,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                        fontWeight: FontWeight.w800,
                                        fontSize: 13.5)),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 8),
                        for (var i = 0; i < passengers.length; i++)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 4),
                            child: Text('${i + 1}. ${passengers[i].ticketLine}',
                                style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                    fontSize: 12.5)),
                          ),
                        const SizedBox(height: 8),
                        _stop(
                            context.l10n.boardingPoint,
                            b.boarding?.name ?? '${b.fromCity}, Gate No. 3',
                            b.boarding?.time ?? b.depTime,
                            AppColors.green),
                        const SizedBox(height: 8),
                        _stop(
                            context.l10n.droppingPoint,
                            b.dropping?.name ?? '${b.toCity}, Bus Stand',
                            b.dropping?.time ?? b.arrTime,
                            AppColors.red),
                      ],
                    ),
                  ),
                  const SizedBox(width: 10),
                  Column(
                    children: [
                      Container(
                        width: 96,
                        height: 96,
                        decoration: BoxDecoration(
                          color: AppColors.surface,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: AppColors.border, width: 1.5),
                        ),
                        padding: const EdgeInsets.all(4),
                        child: b.qrData.isEmpty
                            ? Icon(Icons.qr_code_2_rounded,
                                size: 82, color: AppColors.textDark)
                            : QrImageView(
                                data: b.qrData,
                                padding: EdgeInsets.zero,
                              ),
                      ),
                      const SizedBox(height: 6),
                      Text(context.l10n.scanForCheckIn,
                          style: TextStyle(
                              fontSize: 11, fontWeight: FontWeight.w700)),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.greenLight,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  children: [
                    Icon(Icons.verified_user, color: AppColors.green, size: 26),
                    SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(context.l10n.paymentSuccessful,
                              style: TextStyle(
                                  color: AppColors.green,
                                  fontWeight: FontWeight.w800)),
                          Text(
                              context.l10n.bookingValidForTravel,
                              style: TextStyle(fontSize: 12)),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              TripHelpCard(b: b),
              if (b.cancelRequest?.pending == true) ...[
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.orangeLight,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.hourglass_top_rounded,
                          color: AppColors.orange, size: 22),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(context.l10n.cancelPending,
                                style: const TextStyle(
                                    color: AppColors.orange,
                                    fontWeight: FontWeight.w800)),
                            Text(context.l10n.cancelPendingSub,
                                style: const TextStyle(fontSize: 12)),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 14),
              Row(
                children: [
                  Icon(Icons.info_outline, color: AppColors.primary, size: 20),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text(context.l10n.importantInstructions,
                        style: TextStyle(
                            fontWeight: FontWeight.w800, fontSize: 15)),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              ...[
                context.l10n.instrCarryId,
                context.l10n.instrReachEarly,
                context.l10n.instrShowTicket,
                context.l10n.instrCancellation,
              ].map((t) => Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('• ',
                            style: TextStyle(fontWeight: FontWeight.w800)),
                        Expanded(
                            child: Text(t,
                                style: const TextStyle(fontSize: 12.5))),
                      ],
                    ),
                  )),
            ],
          ),
        ),
      ],
    );
  }

  Widget _stop(String title, String place, String time, Color c) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(top: 4),
          child: Container(
              width: 9,
              height: 9,
              decoration: BoxDecoration(color: c, shape: BoxShape.circle)),
        ),
        const SizedBox(width: 6),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title,
                  style: const TextStyle(
                      fontWeight: FontWeight.w800, fontSize: 12)),
              Text('$place • $time',
                  style: TextStyle(
                      fontSize: 11.5, color: AppColors.textGrey)),
            ],
          ),
        ),
      ],
    );
  }

  Widget _miniAction(IconData icon, String label, VoidCallback onTap) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          height: 48,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: AppColors.primary),
          ),
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(icon, color: AppColors.primary, size: 17),
                Text(label,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                        fontSize: 9.5,
                        color: AppColors.primary,
                        fontWeight: FontWeight.w700,
                        height: 1.05)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
