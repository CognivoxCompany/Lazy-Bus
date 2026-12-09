import 'package:flutter/material.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/brand_logo.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/buttons.dart';
import '../../../../shared/widgets/cards.dart';
import '../../bookings/widgets/ticket_tools.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class BookingSuccessScreen extends StatelessWidget {
  final Booking? booking;
  const BookingSuccessScreen({super.key, this.booking});

  @override
  Widget build(BuildContext context) {
    final booking = this.booking ?? DummyData.bookings.first;
    final board = booking.boarding ?? DummyData.boardingPoints.first;
    final drop = booking.dropping ?? DummyData.droppingPoints.first;
    final top = MediaQuery.of(context).padding.top;

    return Scaffold(
      backgroundColor: AppColors.background,
      bottomNavigationBar: Container(
        color: Colors.white,
        padding: EdgeInsets.fromLTRB(
            14, 10, 14, 12 + MediaQuery.of(context).padding.bottom),
        child: Row(
          children: [
            Expanded(
              child: OutlineBtn(
                label: context.l10n.goToHome,
                icon: Icons.home_outlined,
                color: AppColors.primary,
                height: 48,
                onTap: () => Navigator.pushNamedAndRemoveUntil(
                    context, '/home', (_) => false),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: GradientButton(
                label: context.l10n.navMyBookings,
                icon: Icons.confirmation_number_outlined,
                height: 48,
                fontSize: 15,
                onTap: () => Navigator.pushNamedAndRemoveUntil(
                    context, '/my-bookings', (_) => false),
              ),
            ),
          ],
        ),
      ),
      body: SingleChildScrollView(
        child: Stack(
          children: [
            Container(
              constraints: BoxConstraints(minHeight: 265 + top),
              width: double.infinity,
              decoration:
                  const BoxDecoration(gradient: AppColors.headerGradient),
              child: Stack(
                children: [
                  const Positioned.fill(child: HeaderArt()),
                  Padding(
                    padding: EdgeInsets.fromLTRB(12, top + 8, 12, 16),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            IconButton(
                              onPressed: () => Navigator.pushNamedAndRemoveUntil(
                                  context, '/home', (_) => false),
                              icon: const Icon(Icons.arrow_back,
                                  color: Colors.white),
                            ),
                            const Spacer(),
                            const BrandLogo(size: 24),
                            const Spacer(),
                            const SizedBox(width: 48),
                          ],
                        ),
                        Container(
                          width: 58,
                          height: 58,
                          decoration: const BoxDecoration(
                            color: AppColors.green,
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(Icons.check,
                              color: Colors.white, size: 36),
                        ),
                        const SizedBox(height: 8),
                        Text(context.l10n.bookingConfirmedExcl,
                            style: TextStyle(
                                color: Colors.white,
                                fontSize: 25,
                                fontWeight: FontWeight.w900)),
                        Text(context.l10n.ticketBookedSuccess,
                            style: TextStyle(color: Colors.white70, fontSize: 13)),
                        const SizedBox(height: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 14, vertical: 6),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.14),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(color: Colors.white38),
                          ),
                          child: Text(context.l10n.bookingIdValue(booking.pnr),
                              style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w700)),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: EdgeInsets.fromLTRB(14, 240 + top, 14, 24),
              child: Column(
                children: [
                  AppCard(
                    child: Column(
                      children: [
                        OperatorHeader(
                          operator: booking.operator,
                          type: booking.type,
                          color: booking.color,
                        ),
                        const SizedBox(height: 12),
                        JourneyRow(booking),
                        const Divider(height: 22),
                        InfoStrip([
                          InfoItem(
                              icon: Icons.event_seat_outlined,
                              label: context.l10n.seats,
                              value: booking.seats,
                              valueSize: 13.5),
                          InfoItem(
                              icon: Icons.people_outline,
                              label: context.l10n.passengers,
                              value: '${booking.passengers}',
                              valueSize: 14),
                          InfoItem(
                              icon: Icons.access_time,
                              label: context.l10n.duration,
                              value: booking.duration,
                              valueSize: 13.5),
                          InfoItem(
                              icon: Icons.confirmation_number_outlined,
                              label: context.l10n.totalPaid,
                              value: booking.total > 0
                                  ? money(booking.total)
                                  : rupee(booking.amount),
                              valueColor: AppColors.green,
                              valueSize: 14),
                        ]),
                      ],
                    ),
                  ),
                  AppCard(
                    color: AppColors.greenLight,
                    borderColor: const Color(0xFFBBE7C6),
                    onTap: () =>
                        Navigator.pushNamed(context, '/ticket', arguments: booking),
                    child: Row(
                      children: [
                        Icon(Icons.confirmation_number_rounded,
                            color: AppColors.green, size: 30),
                        SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(context.l10n.eTicketGenerated,
                                  style: TextStyle(
                                      color: AppColors.green,
                                      fontWeight: FontWeight.w800,
                                      fontSize: 15.5)),
                              Text(context.l10n.tapViewETicket,
                                  style: TextStyle(fontSize: 12.5)),
                            ],
                          ),
                        ),
                        Icon(Icons.check_circle, color: AppColors.green),
                      ],
                    ),
                  ),
                  Row(
                    children: [
                      Expanded(
                        child: OutlineBtn(
                          label: context.l10n.downloadTicketPdf,
                          icon: Icons.download_rounded,
                          onTap: () => downloadTicketPdf(context, booking),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: OutlineBtn(
                          label: context.l10n.shareOnWhatsApp,
                          icon: Icons.chat_outlined,
                          color: AppColors.green,
                          onTap: () => shareOnWhatsApp(context, booking),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  SectionCard(
                    title: context.l10n.tripDetails,
                    icon: Icons.directions_bus_outlined,
                    child: Column(
                      children: [
                        _tripStop(AppColors.green, context.l10n.boardingPoint,
                            board.name, board.time),
                        const Divider(height: 16),
                        _tripStop(AppColors.red, context.l10n.droppingPoint,
                            drop.name, drop.time),
                      ],
                    ),
                  ),
                  SectionCard(
                    title: context.l10n.whatsNext,
                    icon: Icons.event_note_outlined,
                    child: Row(
                      children: [
                        _nextTile(Icons.notifications_none_rounded,
                            context.l10n.getTravelUpdates, context.l10n.realTimeAlerts,
                            AppColors.primary,
                            () => Navigator.pushNamed(context, '/notifications')),
                        const SizedBox(width: 8),
                        _nextTile(Icons.location_on_outlined, context.l10n.trackBus,
                            context.l10n.liveBusLocation, AppColors.red,
                            () => showComingSoon(context, context.l10n.liveTracking)),
                        const SizedBox(width: 8),
                        _nextTile(Icons.cancel_outlined, context.l10n.viewETicket,
                            context.l10n.qrPassRules, AppColors.green,
                            () => Navigator.pushNamed(context, '/ticket',
                                arguments: booking)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _tripStop(Color c, String title, String sub, String time) {
    return Row(
      children: [
        Container(
            width: 12,
            height: 12,
            decoration: BoxDecoration(color: c, shape: BoxShape.circle)),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title,
                  style: const TextStyle(
                      fontWeight: FontWeight.w800, fontSize: 14)),
              Text(sub,
                  style: const TextStyle(
                      fontSize: 12, color: AppColors.textGrey)),
            ],
          ),
        ),
        Text(time, style: const TextStyle(fontWeight: FontWeight.w800)),
      ],
    );
  }

  Widget _nextTile(IconData icon, String title, String sub, Color c,
      VoidCallback onTap) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: AppColors.background,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: AppColors.border),
          ),
          child: Column(
            children: [
              Icon(icon, color: c, size: 24),
              const SizedBox(height: 6),
              Text(title,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                      fontSize: 11.5, fontWeight: FontWeight.w800)),
              Text(sub,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                      fontSize: 10, color: AppColors.textGrey)),
            ],
          ),
        ),
      ),
    );
  }
}
