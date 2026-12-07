import 'package:flutter/material.dart';

class Bus {
  final String id;
  final String operator;
  final String type;
  final double rating;
  final String ratingCount;
  final String depTime;
  final String depPlace;
  final String arrTime;
  final String arrPlace;
  final String duration;
  final bool nextDay;
  final int price;
  final int seatsLeft;
  final List<String> amenities;
  final bool isAc;
  final bool isSleeper;
  final bool popular;
  final bool fillingFast;
  final Color color;

  const Bus({
    required this.id,
    required this.operator,
    required this.type,
    required this.rating,
    required this.ratingCount,
    required this.depTime,
    required this.depPlace,
    required this.arrTime,
    required this.arrPlace,
    required this.duration,
    this.nextDay = true,
    required this.price,
    required this.seatsLeft,
    required this.amenities,
    required this.isAc,
    required this.isSleeper,
    this.popular = false,
    this.fillingFast = false,
    required this.color,
  });
}

class StopPoint {
  final String name;
  final String address;
  final String time;
  const StopPoint(this.name, this.address, this.time);
}

class Passenger {
  String name;
  int age;
  String gender; // Male / Female
  Passenger({this.name = '', this.age = 0, this.gender = 'Male'});
}

enum BookingStatus { upcoming, completed, cancelled }

class Booking {
  final String pnr;
  final String operator;
  final String type;
  final String fromCity;
  final String toCity;
  final String depDate;
  final String depTime;
  final String arrDate;
  final String arrTime;
  final String duration;
  final String seats;
  final int passengers;
  final int amount;
  final BookingStatus status;
  final Color color;

  const Booking({
    required this.pnr,
    required this.operator,
    required this.type,
    required this.fromCity,
    required this.toCity,
    required this.depDate,
    required this.depTime,
    required this.arrDate,
    required this.arrTime,
    required this.duration,
    required this.seats,
    required this.passengers,
    required this.amount,
    required this.status,
    required this.color,
  });
}

enum NotifType { booking, offer, update }

class AppNotification {
  final String title;
  final String body;
  final String time;
  final String section; // Today / Yesterday / Earlier
  final NotifType type;
  final IconData icon;
  final Color color;
  final bool unread;
  const AppNotification({
    required this.title,
    required this.body,
    required this.time,
    required this.section,
    required this.type,
    required this.icon,
    required this.color,
    this.unread = false,
  });
}

class PopularRoute {
  final String from;
  final String to;
  final int price;
  final IconData icon;
  final Color color;
  const PopularRoute(this.from, this.to, this.price, this.icon, this.color);
}

class Coupon {
  final String code;
  final String title;
  final String description;
  final int discount; // flat amount for dummy UI
  const Coupon(this.code, this.title, this.description, this.discount);
}

/// Booking flow ke beech data ek screen se dusri screen tak le jaane ke liye.
/// Backend aane ke baad isko state management (Provider/Riverpod) se replace karenge.
class BookingDraft {
  BookingDraft._();
  static final BookingDraft instance = BookingDraft._();

  String from = 'Delhi (DEL)';
  String to = 'Jaipur (JAI)';
  DateTime date = DateTime(2026, 12, 10);
  int passengerCount = 2;
  Bus? bus;
  List<String> seats = ['4A', '4B'];
  int boardingIndex = 0;
  int droppingIndex = 0;
  List<Passenger> passengers = [];
  Coupon? coupon;
  String mobile = '98765 43210';
  String email = 'prince.raj@lpu.in';

  static const int convenienceFee = 20;

  int get seatFare => (bus?.price ?? 0) * seats.length;
  int get discount => coupon?.discount ?? 0;
  int get total => seatFare + convenienceFee - discount;
}
