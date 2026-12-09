import 'dart:typed_data';

import 'package:add_2_calendar/add_2_calendar.dart';
import 'package:flutter/material.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/network/content_api.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';

/* E-Ticket actions: share, PDF (save / print), WhatsApp and Add to Calendar. */

void _toast(BuildContext context, String msg) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(msg)));
}

/// "Rs. 1,234.50" – the PDF's built-in font has no ₹ sign.
String _rs(Booking b) => (b.total > 0 ? money(b.total) : rupee(b.amount)).replaceFirst('₹', 'Rs. ');

String _boarding(Booking b) => '${b.boarding?.name ?? b.fromCity}, ${b.boarding?.time ?? b.depTime}';
String _dropping(Booking b) => '${b.dropping?.name ?? b.toCity}, ${b.dropping?.time ?? b.arrTime}';

/// Plain-text ticket summary for WhatsApp / any app.
String ticketText(Booking b) {
  final lines = [
    '${AppConstants.appName} bus ticket – Booking confirmed',
    '${b.fromCity} → ${b.toCity}',
    'Date: ${b.depDate}, departs ${b.depTime}',
    'PNR: ${b.pnr}${b.bookingNo.isNotEmpty ? '  •  Booking ID: ${b.bookingNo}' : ''}',
    'Bus: ${b.operator}${b.type.isNotEmpty ? ' (${b.type})' : ''}',
    'Seats: ${b.seats}',
    'Boarding: ${_boarding(b)}',
    'Dropping: ${_dropping(b)}',
    if (b.passengerList.isNotEmpty)
      'Passengers: ${b.passengerList.map((p) => '${p.name} (${p.seatNo})').join(', ')}',
    '',
    'Show the e-ticket in the ${AppConstants.appName} app while boarding.',
  ];
  return lines.join('\n');
}

String _fileName(Booking b) => '${AppConstants.appName}-Ticket-${b.pnr}.pdf';

/// A4 e-ticket with QR, passengers and instructions.
Future<Uint8List> buildTicketPdf(Booking b) async {
  var cutoff = 4;
  var phone = AppConstants.supportPhone;
  var email = AppConstants.supportEmail;
  try {
    final s = await ContentApi.instance.siteInfo();
    cutoff = s.cancellationCutoffHours;
    if (s.supportPhone.isNotEmpty) phone = s.supportPhone;
    if (s.supportEmail.isNotEmpty) email = s.supportEmail;
  } catch (_) {}

  const blue = PdfColor.fromInt(0xFF1A4FD8);
  const grey = PdfColor.fromInt(0xFF5B6478);
  const tint = PdfColor.fromInt(0xFFE8EEFC);
  const green = PdfColor.fromInt(0xFF1B9E3E);
  final label = pw.TextStyle(fontSize: 9, color: grey);
  final value = pw.TextStyle(fontSize: 11, fontWeight: pw.FontWeight.bold);

  pw.Widget field(String l, String v) => pw.Column(
        crossAxisAlignment: pw.CrossAxisAlignment.start,
        children: [pw.Text(l, style: label), pw.SizedBox(height: 2), pw.Text(v, style: value)],
      );

  final doc = pw.Document(title: 'E-Ticket ${b.pnr}', author: AppConstants.appName);
  doc.addPage(
    pw.Page(
      pageFormat: PdfPageFormat.a4,
      margin: const pw.EdgeInsets.all(32),
      build: (_) => pw.Column(
        crossAxisAlignment: pw.CrossAxisAlignment.start,
        children: [
          pw.Container(
            padding: const pw.EdgeInsets.all(14),
            decoration: const pw.BoxDecoration(
              color: blue,
              borderRadius: pw.BorderRadius.all(pw.Radius.circular(8)),
            ),
            child: pw.Row(
              mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
              children: [
                pw.Column(
                  crossAxisAlignment: pw.CrossAxisAlignment.start,
                  children: [
                    pw.Text(AppConstants.appName,
                        style: pw.TextStyle(fontSize: 22, fontWeight: pw.FontWeight.bold, color: PdfColors.white)),
                    pw.Text('E-Ticket', style: const pw.TextStyle(fontSize: 12, color: PdfColors.white)),
                  ],
                ),
                pw.Column(
                  crossAxisAlignment: pw.CrossAxisAlignment.end,
                  children: [
                    pw.Text('PNR', style: const pw.TextStyle(fontSize: 9, color: PdfColors.white)),
                    pw.Text(b.pnr,
                        style: pw.TextStyle(fontSize: 18, fontWeight: pw.FontWeight.bold, color: PdfColors.white)),
                    if (b.bookingNo.isNotEmpty)
                      pw.Text('Booking ID: ${b.bookingNo}',
                          style: const pw.TextStyle(fontSize: 9, color: PdfColors.white)),
                  ],
                ),
              ],
            ),
          ),
          pw.SizedBox(height: 8),
          pw.Text(b.status == BookingStatus.cancelled ? 'BOOKING CANCELLED' : 'BOOKING CONFIRMED',
              style: pw.TextStyle(
                  fontSize: 11,
                  fontWeight: pw.FontWeight.bold,
                  color: b.status == BookingStatus.cancelled ? PdfColors.red : green)),
          pw.SizedBox(height: 12),
          pw.Row(
            crossAxisAlignment: pw.CrossAxisAlignment.start,
            children: [
              pw.Expanded(
                child: pw.Column(
                  crossAxisAlignment: pw.CrossAxisAlignment.start,
                  children: [
                    pw.Text('${b.fromCity}  ->  ${b.toCity}',
                        style: pw.TextStyle(fontSize: 18, fontWeight: pw.FontWeight.bold)),
                    pw.SizedBox(height: 4),
                    pw.Text('${b.operator}${b.type.isNotEmpty ? '  |  ${b.type}' : ''}',
                        style: const pw.TextStyle(fontSize: 11, color: grey)),
                    pw.SizedBox(height: 12),
                    pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
                      pw.Expanded(child: field('Departure', '${b.depDate}\n${b.depTime}')),
                      pw.Expanded(child: field('Arrival', '${b.arrDate}\n${b.arrTime}')),
                      pw.Expanded(child: field('Duration', b.duration)),
                    ]),
                    pw.SizedBox(height: 10),
                    field('Boarding point', _boarding(b)),
                    pw.SizedBox(height: 6),
                    field('Dropping point', _dropping(b)),
                    pw.SizedBox(height: 10),
                    pw.Row(children: [
                      pw.Expanded(child: field('Seats', b.seats)),
                      pw.Expanded(child: field('Passengers', '${b.passengers}')),
                      pw.Expanded(child: field('Total paid', _rs(b))),
                    ]),
                  ],
                ),
              ),
              pw.SizedBox(width: 16),
              if (b.qrData.isNotEmpty)
                pw.Column(children: [
                  pw.Container(
                    width: 120,
                    height: 120,
                    padding: const pw.EdgeInsets.all(6),
                    decoration: pw.BoxDecoration(border: pw.Border.all(color: grey, width: 0.5)),
                    child: pw.BarcodeWidget(barcode: pw.Barcode.qrCode(), data: b.qrData),
                  ),
                  pw.SizedBox(height: 4),
                  pw.Text('Scan for check-in', style: label),
                ]),
            ],
          ),
          pw.SizedBox(height: 16),
          if (b.passengerList.isNotEmpty) ...[
            pw.Text('Passenger details', style: pw.TextStyle(fontSize: 12, fontWeight: pw.FontWeight.bold)),
            pw.SizedBox(height: 6),
            pw.TableHelper.fromTextArray(
              headers: ['#', 'Name', 'Gender', 'Age', 'Seat'],
              data: [
                for (var i = 0; i < b.passengerList.length; i++)
                  [
                    '${i + 1}',
                    b.passengerList[i].name,
                    b.passengerList[i].gender,
                    '${b.passengerList[i].age}',
                    b.passengerList[i].seatNo,
                  ],
              ],
              headerDecoration: const pw.BoxDecoration(color: tint),
              headerStyle: pw.TextStyle(fontSize: 10, fontWeight: pw.FontWeight.bold),
              cellStyle: const pw.TextStyle(fontSize: 10),
              border: pw.TableBorder.all(color: PdfColors.grey300, width: 0.5),
              cellAlignment: pw.Alignment.centerLeft,
            ),
            pw.SizedBox(height: 16),
          ],
          pw.Text('Important instructions', style: pw.TextStyle(fontSize: 12, fontWeight: pw.FontWeight.bold)),
          pw.SizedBox(height: 6),
          for (final t in [
            'Carry a valid government photo ID (Aadhaar, PAN, Driving Licence, etc.) during travel.',
            'Reach the boarding point at least 15-20 minutes before departure.',
            'Show this e-ticket (printed or on mobile) to the bus staff while boarding.',
            'Cancellation is allowed up to $cutoff hours before departure from My Bookings in the app.',
          ])
            pw.Padding(
              padding: const pw.EdgeInsets.only(bottom: 3),
              child: pw.Text('-  $t', style: const pw.TextStyle(fontSize: 10)),
            ),
          pw.Spacer(),
          pw.Divider(color: PdfColors.grey300),
          pw.Text('${AppConstants.company}  |  Support: $phone  |  $email',
              style: const pw.TextStyle(fontSize: 9, color: grey)),
        ],
      ),
    ),
  );
  return doc.save();
}

/// Opens the system print screen, where "Save as PDF" stores the ticket.
Future<void> downloadTicketPdf(BuildContext context, Booking b) async {
  try {
    final bytes = await buildTicketPdf(b);
    await Printing.layoutPdf(onLayout: (_) async => bytes, name: _fileName(b));
  } catch (_) {
    if (context.mounted) _toast(context, 'Could not create the ticket PDF. Please try again.');
  }
}

/// Share sheet with the PDF ticket and a text summary.
Future<void> shareTicket(BuildContext context, Booking b) async {
  try {
    final bytes = await buildTicketPdf(b);
    await SharePlus.instance.share(ShareParams(
      text: ticketText(b),
      subject: '${AppConstants.appName} ticket ${b.pnr}',
      files: [XFile.fromData(bytes, mimeType: 'application/pdf', name: _fileName(b))],
      fileNameOverrides: [_fileName(b)],
    ));
  } catch (_) {
    try {
      await SharePlus.instance.share(ShareParams(text: ticketText(b)));
    } catch (_) {
      if (context.mounted) _toast(context, 'Could not open the share menu.');
    }
  }
}

/// WhatsApp with the ticket summary; the contact is picked in WhatsApp.
Future<void> shareOnWhatsApp(BuildContext context, Booking b) async {
  final uri = Uri.https('wa.me', '/', {'text': ticketText(b)});
  try {
    if (await launchUrl(uri, mode: LaunchMode.externalApplication)) return;
  } catch (_) {}
  if (context.mounted) await shareTicket(context, b);
}

/// Adds the trip to the phone's calendar app.
Future<void> addTripToCalendar(BuildContext context, Booking b) async {
  final start = b.departureAt;
  if (start == null) {
    _toast(context, 'Trip time is not available for this ticket.');
    return;
  }
  final end = start.add(Duration(minutes: b.durationMinutes > 0 ? b.durationMinutes : 60));
  try {
    final ok = await Add2Calendar.addEvent2Cal(Event(
      title: 'Bus: ${b.fromCity} → ${b.toCity} (PNR ${b.pnr})',
      description: ticketText(b),
      location: b.boarding?.name ?? b.fromCity,
      startDate: start,
      endDate: end,
    ));
    if (!ok && context.mounted) _toast(context, 'No calendar app found on this phone.');
  } catch (_) {
    if (context.mounted) _toast(context, 'No calendar app found on this phone.');
  }
}
