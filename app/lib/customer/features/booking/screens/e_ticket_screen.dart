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
      title: 'E-Ticket',
      headerHeight: 155,
      headerExtra: const Padding(
        padding: EdgeInsets.only(top: 6),
        child: Pill('✓ Booking Confirmed',
            color: Colors.white, bg: AppColors.green, fontSize: 13),
      ),
      bottomBar: Container(
        color: Colors.white,
        padding: EdgeInsets.fromLTRB(
            12, 10, 12, 12 + MediaQuery.of(context).padding.bottom),
        child: Row(
          children: [
            _miniAction(Icons.share_outlined, 'Share',
                () => shareTicket(context, b)),
            const SizedBox(width: 6),
            _miniAction(Icons.download_outlined, 'Download\nPDF',
                () => downloadTicketPdf(context, b)),
            const SizedBox(width: 6),
            _miniAction(Icons.calendar_today_outlined, 'Add to\nCalendar',
                () => addTripToCalendar(context, b)),
            const SizedBox(width: 8),
            Expanded(
              flex: 2,
              child: GradientButton(
                label: 'Go to My Bookings',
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
                      const Text('Booking ID (PNR)',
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
                    label: 'Seats',
                    value: b.seats),
                InfoItem(
                    icon: Icons.people_outline,
                    label: 'Passengers',
                    value: '${b.passengers}'),
                InfoItem(
                    icon: Icons.confirmation_number_outlined,
                    label: 'Total Paid',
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
                          child: const Row(
                            children: [
                              Icon(Icons.person_outline,
                                  size: 18, color: AppColors.primary),
                              SizedBox(width: 6),
                              Flexible(
                                child: Text('Passenger Details',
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
                            'Boarding Point',
                            b.boarding?.name ?? '${b.fromCity}, Gate No. 3',
                            b.boarding?.time ?? b.depTime,
                            AppColors.green),
                        const SizedBox(height: 8),
                        _stop(
                            'Dropping Point',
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
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: AppColors.border, width: 1.5),
                        ),
                        padding: const EdgeInsets.all(4),
                        child: b.qrData.isEmpty
                            ? const Icon(Icons.qr_code_2_rounded,
                                size: 82, color: AppColors.textDark)
                            : QrImageView(
                                data: b.qrData,
                                padding: EdgeInsets.zero,
                              ),
                      ),
                      const SizedBox(height: 6),
                      const Text('Scan for Check-in',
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
                child: const Row(
                  children: [
                    Icon(Icons.verified_user, color: AppColors.green, size: 26),
                    SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Payment Successful',
                              style: TextStyle(
                                  color: AppColors.green,
                                  fontWeight: FontWeight.w800)),
                          Text(
                              'Your booking is confirmed and ticket is valid for travel.',
                              style: TextStyle(fontSize: 12)),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              const Row(
                children: [
                  Icon(Icons.info_outline, color: AppColors.primary, size: 20),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text('Important Instructions',
                        style: TextStyle(
                            fontWeight: FontWeight.w800, fontSize: 15)),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              ...[
                'Carry a valid Govt. ID (Aadhaar, PAN, DL, etc.) during travel.',
                'Reach the boarding point at least 15–20 minutes before departure.',
                'Show this e-ticket (printed or on mobile) to the bus staff during boarding.',
                'Cancellation is allowed up to 4 hours before departure.',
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
                  style: const TextStyle(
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
