import 'package:flutter/material.dart';
import '../../core/theme/app_colors.dart';
import '../models/models.dart';

/// Dummy data - mockups me jo data hai wahi. Backend banne ke baad API se aayega.
class DummyData {
  DummyData._();

  static const userName = 'Prince Raj';
  static const userFirstName = 'Prince';
  static const userPhone = '+91 9304XXXX12';
  static const userEmail = 'princeraj@example.com';
  static const otpPhone = '+91 98765 43210';

  static const cities = [
    'Delhi (DEL)',
    'Jaipur (JAI)',
    'Agra (AGR)',
    'Udaipur (UDR)',
    'Patna (PAT)',
    'Begusarai (BGS)',
    'Lucknow (LKO)',
    'Mumbai (BOM)',
    'Pune (PNQ)',
  ];

  static const popularRoutes = [
    PopularRoute('Delhi', 'Jaipur', 599, Icons.account_balance, Color(0xFFE38B2C)),
    PopularRoute('Delhi', 'Agra', 499, Icons.mosque, Color(0xFF6C8FC7)),
    PopularRoute('Jaipur', 'Udaipur', 699, Icons.castle, Color(0xFFC9A15A)),
  ];

  static const buses = [
    Bus(
      id: 'b1',
      operator: 'Shree Travels',
      type: 'A/C Sleeper (2+1)',
      rating: 4.6,
      ratingCount: '2.8K',
      depTime: '10:00 PM',
      depPlace: 'Delhi (ISBT)',
      arrTime: '03:30 AM',
      arrPlace: 'Jaipur (Sindhi Camp)',
      duration: '5h 30m',
      price: 799,
      seatsLeft: 32,
      amenities: ['AC', 'Sleeper', 'Wi-Fi', 'Charging'],
      isAc: true,
      isSleeper: true,
      popular: true,
      color: Color(0xFF2A5BD7),
    ),
    Bus(
      id: 'b2',
      operator: 'Rajdhani Express',
      type: 'A/C Seater (2+2)',
      rating: 4.4,
      ratingCount: '1.9K',
      depTime: '11:30 PM',
      depPlace: 'Delhi (Kashmiri Gate)',
      arrTime: '04:45 AM',
      arrPlace: 'Jaipur (Sindhi Camp)',
      duration: '5h 15m',
      price: 699,
      seatsLeft: 28,
      amenities: ['AC', 'Seater', 'TV', 'Charging'],
      isAc: true,
      isSleeper: false,
      color: Color(0xFFD32F2F),
    ),
    Bus(
      id: 'b3',
      operator: 'Rajasthan Travels',
      type: 'Non-AC Seater (2+3)',
      rating: 4.2,
      ratingCount: '980',
      depTime: '09:00 PM',
      depPlace: 'Delhi (Anand Vihar)',
      arrTime: '02:45 AM',
      arrPlace: 'Jaipur (Sindhi Camp)',
      duration: '5h 45m',
      price: 549,
      seatsLeft: 40,
      amenities: ['Non-AC', 'Seater', 'Luggage', 'USB Port'],
      isAc: false,
      isSleeper: false,
      color: Color(0xFFF2B705),
    ),
    Bus(
      id: 'b4',
      operator: 'Keshav Travels',
      type: 'A/C Sleeper (2+1)',
      rating: 4.5,
      ratingCount: '1.2K',
      depTime: '10:30 PM',
      depPlace: 'Delhi (ISBT)',
      arrTime: '04:10 AM',
      arrPlace: 'Jaipur (Sindhi Camp)',
      duration: '5h 40m',
      price: 899,
      seatsLeft: 18,
      amenities: ['AC', 'Sleeper', 'Wi-Fi', 'Pillow'],
      isAc: true,
      isSleeper: true,
      fillingFast: true,
      color: Color(0xFF5B8DEF),
    ),
  ];

  static const boardingPoints = [
    StopPoint('Delhi (ISBT)', 'Maharana Pratap ISBT, Kashmiri Gate, Delhi', '10:00 PM'),
    StopPoint('Anand Vihar', 'ISBT Anand Vihar, Delhi', '10:20 PM'),
    StopPoint('Sarai Kale Khan', 'ISBT Sarai Kale Khan, Delhi', '10:40 PM'),
  ];

  static const droppingPoints = [
    StopPoint('Jaipur (Sindhi Camp)', 'Sindhi Camp Bus Stand, Jaipur', '03:30 AM'),
    StopPoint('Jaipur (Vaishali Nagar)', 'Vaishali Nagar Bus Stop, Jaipur', '03:45 AM'),
    StopPoint('Jaipur (Ajmer Road)', 'Ajmer Road Bypass, Jaipur', '04:00 AM'),
  ];

  static const coupons = [
    Coupon('BUS10', 'Flat 10% OFF', 'Get up to ₹300 off on your booking', 100),
    Coupon('FIRSTBUS', 'Flat 15% OFF', 'On your first bus booking', 150),
    Coupon('WEEKEND15', 'Weekend Offer', 'Up to 15% OFF on weekend bookings', 120),
  ];

  static const bookings = [
    Booking(
      pnr: 'BB12576890',
      operator: 'Shree Travels',
      type: 'A/C Sleeper (2+1)',
      fromCity: 'Delhi (ISBT)',
      toCity: 'Jaipur (Sindhi Camp)',
      depDate: 'Wed, 10 Dec 2026',
      depTime: '10:00 PM',
      arrDate: 'Thu, 11 Dec 2026',
      arrTime: '03:30 AM',
      duration: '5h 30m',
      seats: '4A, 4B',
      passengers: 2,
      amount: 1518,
      status: BookingStatus.upcoming,
      color: AppColors.purple,
    ),
    Booking(
      pnr: 'BB98765432',
      operator: 'Rajdhani Express',
      type: 'A/C Seater (2+2)',
      fromCity: 'Patna (ISBT)',
      toCity: 'Delhi (ISBT)',
      depDate: 'Sun, 05 Dec 2026',
      depTime: '08:00 AM',
      arrDate: 'Sun, 05 Dec 2026',
      arrTime: '03:15 PM',
      duration: '7h 15m',
      seats: '10, 11',
      passengers: 2,
      amount: 1120,
      status: BookingStatus.completed,
      color: AppColors.orange,
    ),
    Booking(
      pnr: 'BB65432109',
      operator: 'Bihar Travels',
      type: 'Non A/C Seater (2+3)',
      fromCity: 'Begusarai',
      toCity: 'Patna (ISBT)',
      depDate: 'Fri, 28 Nov 2026',
      depTime: '06:30 PM',
      arrDate: 'Fri, 28 Nov 2026',
      arrTime: '10:50 PM',
      duration: '4h 20m',
      seats: '12, 13',
      passengers: 2,
      amount: 980,
      status: BookingStatus.cancelled,
      color: Color(0xFF1E88E5),
    ),
  ];

  static const notifications = [
    AppNotification(
      title: 'Booking Confirmed ✅',
      body: 'Your bus ticket to Jaipur (PNR: BB12576890) is confirmed.',
      time: '8:32 PM',
      section: 'Today',
      type: NotifType.booking,
      icon: Icons.directions_bus_rounded,
      color: AppColors.primary,
      unread: true,
    ),
    AppNotification(
      title: 'Flat 10% OFF on Bus Tickets! 🔥',
      body: 'Use code BUS10 and get up to ₹300 off on your next booking.',
      time: '6:15 PM',
      section: 'Today',
      type: NotifType.offer,
      icon: Icons.local_offer_outlined,
      color: Color(0xFFE91E63),
      unread: true,
    ),
    AppNotification(
      title: 'Your Bus is on the Way 📍',
      body: 'Your bus from Delhi to Jaipur has started. Track live location now.',
      time: '5:40 PM',
      section: 'Today',
      type: NotifType.booking,
      icon: Icons.directions_bus_rounded,
      color: AppColors.primary,
    ),
    AppNotification(
      title: 'Booking Reminder 🔔',
      body: 'Your journey to Jaipur is tomorrow at 10:00 PM. Boarding: Delhi (ISBT).',
      time: 'Yesterday, 7:00 PM',
      section: 'Yesterday',
      type: NotifType.booking,
      icon: Icons.calendar_month_outlined,
      color: AppColors.purple,
    ),
    AppNotification(
      title: 'Weekend Travel Offer 🎉',
      body: 'Get up to 15% OFF on weekend bus bookings. Use code WEEKEND15.',
      time: 'Yesterday, 1:20 PM',
      section: 'Yesterday',
      type: NotifType.offer,
      icon: Icons.local_offer_outlined,
      color: Color(0xFFE91E63),
    ),
    AppNotification(
      title: 'Refund Processed ✅',
      body: '₹980 has been refunded to your original payment method (Booking ID: BB65432109).',
      time: '28 Nov, 4:10 PM',
      section: 'Earlier',
      type: NotifType.booking,
      icon: Icons.replay_rounded,
      color: AppColors.green,
    ),
    AppNotification(
      title: 'New Route Available ✨',
      body: 'Now book buses from Begusarai to Patna. Check timings and offers.',
      time: '26 Nov, 11:30 AM',
      section: 'Earlier',
      type: NotifType.offer,
      icon: Icons.add_road,
      color: AppColors.primary,
    ),
    AppNotification(
      title: 'App Update Available',
      body: 'A new version of LazyBus is available with better performance and new features. Update now.',
      time: '25 Nov, 9:15 AM',
      section: 'Earlier',
      type: NotifType.update,
      icon: Icons.download_rounded,
      color: AppColors.primary,
    ),
  ];

  static const faqs = [
    ['How can I book a bus ticket?', 'Search your route, select a bus and seats, enter passenger details and pay securely.'],
    ['Can I cancel or reschedule my booking?', 'Yes, cancellation is allowed up to 4 hours before departure from My Bookings.'],
    ['When will I get my refund?', 'Refunds are processed to the original payment method within 5-7 working days.'],
    ['What payment methods are supported?', 'UPI, Credit/Debit Cards, Net Banking and Wallets are supported.'],
  ];
}
