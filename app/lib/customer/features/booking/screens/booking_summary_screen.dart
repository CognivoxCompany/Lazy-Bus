import 'package:flutter/material.dart';

import '../../../../core/network/booking_api.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/data/dummy_data.dart';
import '../../../../shared/models/models.dart';
import '../../../../shared/widgets/bus_widgets.dart';
import '../../../../shared/widgets/cards.dart';
import '../../../../shared/widgets/header_scaffold.dart';
import '../../../../l10n/l10n.dart';

class BookingSummaryScreen extends StatefulWidget {
  const BookingSummaryScreen({super.key});

  @override
  State<BookingSummaryScreen> createState() => _BookingSummaryScreenState();
}

class _BookingSummaryScreenState extends State<BookingSummaryScreen> {
  final _draft = BookingDraft.instance;
  final _api = BookingApi.instance;
  final _couponCtrl = TextEditingController();
  String? _couponMsg;
  bool _couponError = false;
  bool _quoting = false;
  String? _quoteError;
  Future<List<OfferInfo>>? _offers;

  @override
  void initState() {
    super.initState();
    _couponCtrl.text = _draft.couponCode;
    _fetchQuote(_draft.couponCode, announce: false);
  }

  @override
  void dispose() {
    _couponCtrl.dispose();
    super.dispose();
  }

  /// Server fare for the held seats, with [code] when given. A coupon that
  /// does not apply falls back to the plain fare.
  Future<void> _fetchQuote(String code, {bool announce = true}) async {
    final bus = _draft.bus;
    if (bus == null || bus.scheduleId.isEmpty || _draft.seats.isEmpty) {
      setState(() => _quoteError = l10nNow.selectSeatsFirst);
      return;
    }
    setState(() {
      _quoting = true;
      _quoteError = null;
    });
    Future<FareQuote> run(String c) => _api.quote(
      scheduleId: bus.scheduleId,
      travelDate: bus.travelDate,
      seats: _draft.seats,
      couponCode: c,
      phone: _draft.mobile,
      boardingPoint: _draft.boardingName,
      droppingPoint: _draft.droppingName,
    );
    try {
      final q = await run(code);
      if (!mounted) return;
      setState(() {
        _quoting = false;
        _draft.quote = q;
        _draft.couponCode = q.couponCode;
        _couponCtrl.text = q.couponCode;
        _couponError = false;
        _couponMsg = q.couponCode.isEmpty
            ? null
            : context.l10n.couponApplied(q.couponCode, money(q.discount));
      });
    } catch (e) {
      if (!mounted) return;
      if (code.isEmpty) {
        setState(() {
          _quoting = false;
          _quoteError = '$e';
        });
        return;
      }
      setState(() {
        _couponError = true;
        _couponMsg = '$e';
        _draft.couponCode = '';
      });
      await _fetchQuote('', announce: false);
      if (mounted && announce) {
        setState(() {
          _couponError = true;
          _couponMsg = '$e';
        });
      }
    }
  }

  void _applyCode(String code) {
    FocusScope.of(context).unfocus();
    final upper = code.trim().toUpperCase();
    if (upper.isEmpty) {
      setState(() {
        _couponError = true;
        _couponMsg = context.l10n.enterCouponCode;
      });
      return;
    }
    _fetchQuote(upper);
  }

  void _removeCoupon() {
    _couponCtrl.clear();
    setState(() => _couponMsg = null);
    _fetchQuote('', announce: false);
  }

  void _showOffersSheet() {
    _offers ??= _api.offers();
    showModalBottomSheet(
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
                context.l10n.availableOffers,
                style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 12),
              Flexible(
                child: FutureBuilder<List<OfferInfo>>(
                  future: _offers,
                  builder: (ctx, snap) {
                    if (snap.connectionState != ConnectionState.done) {
                      return const Padding(
                        padding: EdgeInsets.all(24),
                        child: Center(child: CircularProgressIndicator()),
                      );
                    }
                    final list = snap.data ?? const <OfferInfo>[];
                    if (snap.hasError || list.isEmpty) {
                      if (snap.hasError) _offers = null;
                      return Padding(
                        padding: const EdgeInsets.all(16),
                        child: Text(
                          snap.hasError
                              ? '${snap.error}'
                              : context.l10n.noOffersNow,
                          style: TextStyle(color: AppColors.textGrey),
                        ),
                      );
                    }
                    return ListView(
                      shrinkWrap: true,
                      children: list
                          .map(
                            (c) => AppCard(
                              onTap: () {
                                Navigator.pop(ctx);
                                _applyCode(c.code);
                              },
                              child: Row(
                                children: [
                                  const Icon(
                                    Icons.local_offer_outlined,
                                    color: AppColors.orange,
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          '${c.code} • ${c.title}',
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                        Text(
                                          c.text,
                                          style: TextStyle(
                                            fontSize: 12,
                                            color: AppColors.textGrey,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  Text(
                                    context.l10n.apply,
                                    style: TextStyle(
                                      color: AppColors.primary,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          )
                          .toList(),
                    );
                  },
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
    final bus = _draft.bus ?? DummyData.buses.first;
    final bStop =
        _draft.boardingStop ??
        DummyData.boardingPoints[_draft.boardingIndex.clamp(
          0,
          DummyData.boardingPoints.length - 1,
        )];
    final dStop =
        _draft.droppingStop ??
        DummyData.droppingPoints[_draft.droppingIndex.clamp(
          0,
          DummyData.droppingPoints.length - 1,
        )];
    final q = _draft.quote;
    final seatPrice = q?.seatFare ?? bus.price;
    final seatFare = q?.seatTotal ?? _draft.seatFare;
    // Seats and sleeper berths may have different fares.
    final oneFare =
        _draft.seats
            .map((s) => q?.fareOf(s) ?? _draft.fareOf(s))
            .toSet()
            .length <=
        1;
    final discount = q?.discount ?? 0;
    final cutoff = bus.cancellationCutoffHours;

    return HeaderScaffold(
      title: context.l10n.bookingSummary,
      subtitle: context.l10n.bookingSummarySubtitle,
      headerHeight: 190,
      bottomBar: BottomPriceBar(
        amount: money(_draft.total),
        label: context.l10n.totalAmount,
        middle: FittedBox(
          fit: BoxFit.scaleDown,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.info_outline, size: 17, color: AppColors.primary),
              SizedBox(width: 4),
              Text(
                context.l10n.fareRules,
                style: TextStyle(
                  color: AppColors.primary,
                  fontWeight: FontWeight.w700,
                  fontSize: 13,
                ),
              ),
            ],
          ),
        ),
        buttonText: context.l10n.proceedToPayment,
        onTap: () {
          if (_quoting) return;
          if (q == null) {
            _fetchQuote(_draft.couponCode, announce: false);
            return;
          }
          Navigator.pushNamed(context, '/payment');
        },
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
          title: context.l10n.passengerDetailsCount(
            '${_draft.passengers.length}',
          ),
          icon: Icons.groups_outlined,
          trailing: InkWell(
            onTap: () => Navigator.pop(context),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: AppColors.border),
              ),
              child: Row(
                children: [
                  Icon(Icons.edit, size: 15, color: AppColors.primary),
                  SizedBox(width: 4),
                  Text(
                    context.l10n.edit,
                    style: TextStyle(fontWeight: FontWeight.w700),
                  ),
                ],
              ),
            ),
          ),
          child: Column(
            children: List.generate(_draft.passengers.length, (i) {
              final p = _draft.passengers[i];
              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Row(
                  children: [
                    const Icon(
                      Icons.person_outline,
                      color: AppColors.primary,
                      size: 20,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        '${i + 1}. ${p.name}  (${genderName(p.gender)}, ${p.age})',
                        style: const TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    if (i == 0) Pill(context.l10n.primary),
                  ],
                ),
              );
            }),
          ),
        ),
        SectionCard(
          title: context.l10n.applyCouponOffer,
          icon: Icons.local_offer_outlined,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _couponCtrl,
                      textCapitalization: TextCapitalization.characters,
                      readOnly: _draft.couponCode.isNotEmpty,
                      decoration: InputDecoration(
                        hintText: context.l10n.enterCouponHint,
                        prefixIcon: Icon(
                          Icons.confirmation_number_outlined,
                          color: Color(0xFFE91E63),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  ElevatedButton(
                    onPressed: _quoting
                        ? null
                        : _draft.couponCode.isNotEmpty
                        ? _removeCoupon
                        : () => _applyCode(_couponCtrl.text),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primary,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 13,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    child: Text(
                      _draft.couponCode.isNotEmpty
                          ? context.l10n.remove
                          : context.l10n.apply,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
              // Offers link on its own line so the code box has room.
              const SizedBox(height: 10),
              InkWell(
                onTap: _showOffersSheet,
                borderRadius: BorderRadius.circular(10),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 10,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.orangeLight,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.local_offer_rounded,
                        size: 18,
                        color: AppColors.orange,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          context.l10n.availableOffers,
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      Text(
                        context.l10n.viewAllOffers,
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                          color: AppColors.primary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              if (_couponMsg != null)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(
                    _couponMsg!,
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                      color: _couponError ? AppColors.red : AppColors.green,
                    ),
                  ),
                ),
            ],
          ),
        ),
        SectionCard(
          title: context.l10n.fareDetails,
          icon: Icons.layers_outlined,
          child: Column(
            children: [
              if (_quoting && q == null)
                const Padding(
                  padding: EdgeInsets.only(bottom: 8),
                  child: LinearProgressIndicator(),
                ),
              if (_quoteError != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Text(
                    _quoteError!,
                    style: const TextStyle(
                      color: AppColors.red,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              _fareRow(
                oneFare
                    ? context.l10n.seatFareCalc(
                        rupee(
                          _draft.seats.isEmpty
                              ? seatPrice
                              : (q?.fareOf(_draft.seats.first) ??
                                    _draft.fareOf(_draft.seats.first)),
                        ),
                        '${_draft.seats.length}',
                      )
                    : context.l10n.seatsList(_draft.seats.join(', ')),
                rupee(seatFare),
              ),
              const SizedBox(height: 8),
              _fareRow(
                context.l10n.convenienceFee,
                money(q?.convenienceFee ?? _draft.convenienceFee),
              ),
              if (q != null && q.gst > 0) ...[
                const SizedBox(height: 8),
                _fareRow(
                  'GST (${q.gstRate.toStringAsFixed(q.gstRate % 1 == 0 ? 0 : 1)}%)',
                  money(q.gst),
                ),
              ],
              if (discount > 0) ...[
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 8,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.greenLight,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          context.l10n.offerDiscountCode(q!.couponCode),
                          style: const TextStyle(
                            color: AppColors.green,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        '- ${money(discount)}',
                        style: const TextStyle(
                          color: AppColors.green,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 10),
                child: DashedDivider(),
              ),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      context.l10n.totalPayableAmount,
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  Text(
                    money(_draft.total),
                    style: const TextStyle(
                      fontSize: 21,
                      fontWeight: FontWeight.w900,
                      color: AppColors.orange,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        AppCard(
          color: AppColors.greenLight,
          borderColor: AppColors.greenBorder,
          child: Row(
            children: [
              const Icon(
                Icons.verified_user_outlined,
                color: AppColors.green,
                size: 28,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      context.l10n.freeCancellation,
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: AppColors.green,
                      ),
                    ),
                    Text(
                      context.l10n.cancelUpToRefund('$cutoff'),
                      style: const TextStyle(fontSize: 12.5),
                    ),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right, color: AppColors.green),
            ],
          ),
        ),
      ],
    );
  }

  Widget _fareRow(String label, String val) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Expanded(child: Text(label, style: const TextStyle(fontSize: 14.5))),
        const SizedBox(width: 8),
        Text(
          val,
          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
        ),
      ],
    );
  }
}
