// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get monthsShort => 'Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec';

  @override
  String get weekdaysShort => 'Mon,Tue,Wed,Thu,Fri,Sat,Sun';

  @override
  String get errNoInternet =>
      'No internet connection. Please check your network.';

  @override
  String get errServerSlow => 'Server is taking too long. Please try again.';

  @override
  String get errServerUnreachable =>
      'Could not reach the server. Please try again.';

  @override
  String errSomethingWrongCode(String code) {
    return 'Something went wrong ($code).';
  }

  @override
  String get errGoogleNoAccount =>
      'Google did not return your account. Please try again.';

  @override
  String get errGoogleUnavailable =>
      'Google login is not available right now. Please use Email.';

  @override
  String get errGoogleFailed =>
      'Google login failed. Please try again or use Email.';

  @override
  String get errLoginFailed => 'Login failed. Please try again.';

  @override
  String get errInvalidMobile => 'Please enter a valid 10-digit mobile number.';

  @override
  String get errWrongOtp => 'Wrong OTP. Please check and try again.';

  @override
  String get errOtpExpired => 'This OTP has expired. Tap Resend OTP.';

  @override
  String get errTooManyAttempts =>
      'Too many attempts. Please try again later or use Email.';

  @override
  String get errCheckInternet =>
      'Could not reach the server. Check your internet and try again.';

  @override
  String get errPhoneOtpUnavailable =>
      'Mobile OTP login is not available right now. Please use Email.';

  @override
  String get view => 'View';

  @override
  String get supportCatBooking => 'Booking';

  @override
  String get supportCatPayment => 'Payment';

  @override
  String get supportCatRefund => 'Refund';

  @override
  String get supportCatCancellation => 'Cancellation';

  @override
  String get supportCatBusService => 'Bus service';

  @override
  String get supportCatAccount => 'Account / Login';

  @override
  String get supportCatApp => 'App problem';

  @override
  String get supportCatOther => 'Other';

  @override
  String get statusOpen => 'Open';

  @override
  String get statusInProgress => 'In progress';

  @override
  String get statusResolved => 'Resolved';

  @override
  String get statusClosed => 'Closed';

  @override
  String get upperDeck => 'Upper Deck';

  @override
  String get lowerDeck => 'Lower Deck';

  @override
  String get addressHome => 'Home';

  @override
  String get addressWork => 'Work';

  @override
  String get addressOther => 'Other';

  @override
  String nearLandmark(String landmark) {
    return 'Near $landmark';
  }

  @override
  String get unknownDevice => 'Unknown device';

  @override
  String percentOff(String value) {
    return '$value% OFF';
  }

  @override
  String rupeesOff(String value) {
    return '₹$value OFF';
  }

  @override
  String plusDays(String time, String days) {
    return '$time (+$days Day)';
  }

  @override
  String seatSuffix(String seat) {
    return ' – Seat $seat';
  }

  @override
  String get appTagline => 'Book Your Journey, Hassle-Free!';

  @override
  String reviewsCount(String count) {
    return '($count Reviews)';
  }

  @override
  String get newBadge => '✨ New';

  @override
  String get plusOneDay => '+1 Day';

  @override
  String get statusUpcoming => 'Upcoming';

  @override
  String get statusTravelled => 'Travelled';

  @override
  String get statusCompleted => 'Completed';

  @override
  String get statusCancelled => 'Cancelled';

  @override
  String comingSoon(String what) {
    return '$what is coming soon.';
  }

  @override
  String get thisFeature => 'This feature';

  @override
  String get couldNotLoadCities => 'Could not load cities.';

  @override
  String get tryAgain => 'Try again';

  @override
  String get noRoutesRunning => 'No routes are running right now.';

  @override
  String get navHome => 'Home';

  @override
  String get navSearch => 'Search';

  @override
  String get navMyBookings => 'My Bookings';

  @override
  String get navOffers => 'Offers';

  @override
  String get navProfile => 'Profile';

  @override
  String get splashFastBooking => 'Fast\nBooking';

  @override
  String get splashSecurePayments => 'Secure\nPayments';

  @override
  String get splashExcitingOffers => 'Exciting\nOffers';

  @override
  String get splashSupport => '24×7\nSupport';

  @override
  String get splashCoaches => 'Pan-India AC & Sleeper Coaches';

  @override
  String get loading => 'Loading...';

  @override
  String get skip => 'Skip';

  @override
  String get onbTravelSmart => 'Travel Smart\nTravel Better';

  @override
  String get onbBookAnytime => 'Book Bus Tickets Anytime,\nAnywhere in India';

  @override
  String get onbSafeJourneys => 'Safe, Comfortable & On-Time Bus Journeys';

  @override
  String get onbFastBooking => 'Fast Booking in Seconds';

  @override
  String get onbSecureTransactions => 'Secure & Reliable Transactions';

  @override
  String get onbOffers => 'Exciting Offers & Discounts';

  @override
  String get onbSupport => '24×7 Customer Support';

  @override
  String get onbBusTicket => 'Bus Ticket';

  @override
  String get bookingConfirmed => 'Booking Confirmed';

  @override
  String get onbEasyConvenient => 'Easy & Convenient';

  @override
  String get onbBooking => 'Booking';

  @override
  String get onbYourJourney => 'Your Journey';

  @override
  String get onbOurPriority => 'Our Priority';

  @override
  String onbExploreIndia(String appName) {
    return 'Explore India with $appName ❤️';
  }

  @override
  String get onbLetsGetStarted => 'Let\'s Get Started!';

  @override
  String get onbFirstTicket =>
      'Book your first bus ticket\nand start your journey today.';

  @override
  String get getStarted => 'Get Started';

  @override
  String get skipForNow => 'Skip for Now';

  @override
  String get forgotPassword => 'Forgot Password';

  @override
  String get forgotSubtitle => 'Reset your password via OTP verification';

  @override
  String get accountRecovery => 'Account Recovery';

  @override
  String get forgotHint =>
      'Enter your registered mobile number or email address to receive an OTP.';

  @override
  String get mobileOrEmail => 'Mobile number or Email';

  @override
  String get sendRecoveryOtp => 'Send Recovery OTP';

  @override
  String sendingOtpTo(String phone) {
    return 'Sending OTP to +91 $phone…';
  }

  @override
  String get errInvalidEmail => 'Please enter a valid email address.';

  @override
  String get enterMobileNumber => 'Enter Mobile Number';

  @override
  String get otpWillBeSent =>
      'We will send a 6-digit OTP to verify your number';

  @override
  String get sendOtp => 'Send OTP';

  @override
  String get loginWithEmail => 'Login with Email';

  @override
  String get sendEmailOtp => 'Send Email OTP';

  @override
  String get login => 'Login';

  @override
  String get register => 'Register';

  @override
  String get welcomeBack => 'Welcome Back!';

  @override
  String get loginSubtitle => 'Login to book your next journey';

  @override
  String get loginWithMobile => 'Login with Mobile Number';

  @override
  String get otpOnPhone => 'Get OTP on your phone';

  @override
  String get otpOnEmail => 'Get OTP on your email';

  @override
  String get continueWithGoogle => 'Continue with Google';

  @override
  String get quickSecureLogin => 'Quick & Secure Login';

  @override
  String get createAccount => 'Create Account';

  @override
  String get registerSubtitle => 'Register to start booking bus tickets';

  @override
  String get firstName => 'First Name';

  @override
  String get lastName => 'Last Name';

  @override
  String get emailAddress => 'Email Address';

  @override
  String get phoneNumber => 'Phone Number';

  @override
  String get sendingOtp => 'Sending OTP...';

  @override
  String get registerVerifyOtp => 'Register & Verify OTP';

  @override
  String get enterFirstName => 'Please enter your first name.';

  @override
  String get enterTenDigitMobile => 'Please enter a 10-digit mobile number.';

  @override
  String get or => 'OR';

  @override
  String get dataSafe => 'Your data is safe with us';

  @override
  String get neverShare => 'We never share your information';

  @override
  String get agreePrefix => 'By continuing, you agree to our ';

  @override
  String get and => ' and ';

  @override
  String get termsConditions => 'Terms & Conditions';

  @override
  String get privacyPolicy => 'Privacy Policy';

  @override
  String get agreeSuffix => '';

  @override
  String get errReachLazyBus =>
      'Could not reach LazyBus. Check your internet and try again.';

  @override
  String newOtpSent(String target) {
    return 'A new OTP has been sent to $target';
  }

  @override
  String get enterOtpMobile => 'Enter the 6-digit OTP sent to your mobile.';

  @override
  String get enterOtpEmail => 'Enter the 6-digit OTP sent to your email.';

  @override
  String get otpVerification => 'OTP Verification';

  @override
  String get otpSentTo => 'We\'ve sent a 6-digit OTP to';

  @override
  String get didntReceiveOtp => 'Didn\'t receive the OTP?  ';

  @override
  String resendOtpIn(String seconds) {
    return 'Resend OTP (${seconds}s)';
  }

  @override
  String get resendOtp => 'Resend OTP';

  @override
  String get pleaseWait => 'Please wait…';

  @override
  String get verifyContinue => 'Verify & Continue';

  @override
  String get backToLogin => 'Back to Login';

  @override
  String helloName(String name) {
    return 'Hello, $name 👋';
  }

  @override
  String get homeSubtitle => 'Book bus tickets and travel across India';

  @override
  String get bookBusTickets => 'Book Bus Tickets';

  @override
  String get from => 'From';

  @override
  String get to => 'To';

  @override
  String get journeyDate => 'Journey Date';

  @override
  String get searchBuses => 'Search Buses';

  @override
  String get helpSupport => 'Help & Support';

  @override
  String get referEarn => 'Refer & Earn';

  @override
  String get flatPrefix => 'Flat ';

  @override
  String get useCode => 'Use Code: ';

  @override
  String get popularRoutes => 'Popular Routes';

  @override
  String get viewAll => 'View All';

  @override
  String fareOnwards(String fare) {
    return '$fare onwards';
  }

  @override
  String get trendingOffers => 'Trending Offers';

  @override
  String get newUserOffer => 'New User Offer';

  @override
  String get newUserOfferDesc => 'Get up to ₹200 OFF on your first booking';

  @override
  String get filterAll => 'All Filters';

  @override
  String get filterSortBy => 'Sort By';

  @override
  String get filterBusType => 'Bus Type';

  @override
  String get filterSeatType => 'Seat Type';

  @override
  String get amenities => 'Amenities';

  @override
  String get filterPriceRange => 'Price Range';

  @override
  String get filterPriceRangePerSeat => 'Price Range (Per Seat)';

  @override
  String get filterRatings => 'Ratings';

  @override
  String get filterDepartureTime => 'Departure Time';

  @override
  String get filterBusSeatType => 'Bus & Seat Type';

  @override
  String get sortPriceLowHigh => 'Price: Low to High';

  @override
  String get sortPriceHighLow => 'Price: High to Low';

  @override
  String get sortDepartureEarly => 'Departure: Early';

  @override
  String get sortRatingsHighLow => 'Ratings: High to Low';

  @override
  String get busAc => 'AC';

  @override
  String get busNonAc => 'Non-AC';

  @override
  String get busSleeper => 'Sleeper';

  @override
  String get busSeater => 'Seater';

  @override
  String get amenityWifi => 'Wi-Fi';

  @override
  String get amenityCharging => 'Charging';

  @override
  String get amenityTv => 'TV';

  @override
  String get amenityWaterBottle => 'Water Bottle';

  @override
  String get amenityBlanket => 'Blanket';

  @override
  String get slotBefore6am => 'Before 6 AM';

  @override
  String get slot6amTo12pm => '6 AM - 12 PM';

  @override
  String get slot12pmTo6pm => '12 PM - 6 PM';

  @override
  String get slotAfter6pm => 'After 6 PM';

  @override
  String get filtersSort => 'Filters & Sort';

  @override
  String get filtersSubtitle => 'Refine your search to find the best bus';

  @override
  String get clearAll => 'Clear All';

  @override
  String get applyFilters => 'Apply Filters';

  @override
  String get errLoadBuses => 'Could not load buses. Please try again.';

  @override
  String get availableBuses => 'Available Buses';

  @override
  String passengersCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count Passengers',
      one: '1 Passenger',
    );
    return '$_temp0';
  }

  @override
  String get sortChip => 'Sort ↑↓';

  @override
  String get filters => 'Filters';

  @override
  String get searchingBuses => 'Searching buses…';

  @override
  String get searchFailed => 'Search failed';

  @override
  String busesFound(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count Buses Found',
      one: '1 Bus Found',
    );
    return '$_temp0';
  }

  @override
  String get tryAgainCaps => 'Try Again';

  @override
  String noBusesOn(String from, String to, String date) {
    return 'No buses from $from to $to on $date';
  }

  @override
  String get changeDate => 'Change Date';

  @override
  String get tryAnotherDate => 'Try another date or route.';

  @override
  String get noBusesMatch => 'No buses match these filters';

  @override
  String get clearFilters => 'Clear Filters';

  @override
  String get popular => 'Popular';

  @override
  String get perSeat => 'per seat';

  @override
  String sleeperFare(String price) {
    return 'Sleeper $price';
  }

  @override
  String seatsAvailable(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count Seats Available',
      one: '1 Seat Available',
    );
    return '$_temp0';
  }

  @override
  String get fillingFast => '🔥 Filling Fast';

  @override
  String get selectSeats => 'Select Seats';

  @override
  String get errLoadBusDetails => 'Could not load bus details.';

  @override
  String get busDetails => 'Bus Details';

  @override
  String get selectSeat => 'Select Seat';

  @override
  String get popularCrown => '👑 Popular';

  @override
  String get retry => 'Retry';

  @override
  String get exteriorView => 'Exterior View';

  @override
  String get lowerBerth => 'Lower Berth';

  @override
  String get morePhotos => '+6 Photos';

  @override
  String get boardingDroppingPoints => 'Boarding & Dropping Points';

  @override
  String boardingAt(String name) {
    return 'Boarding: $name';
  }

  @override
  String droppingAt(String name) {
    return 'Dropping: $name';
  }

  @override
  String pointsTapToChange(String boarding, String dropping) {
    return '$boarding boarding · $dropping dropping points — tap to change';
  }

  @override
  String cancellationPolicyLine(String hours, String seats) {
    return 'Cancellation allowed up to $hours hours before departure · Max $seats seats per booking';
  }

  @override
  String get ratingsReviews => 'Ratings & Reviews';

  @override
  String get noReviewsYet =>
      'No reviews yet. Travellers can rate this bus after their trip.';

  @override
  String reviewsCountN(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count Reviews',
      one: '1 Review',
    );
    return '($_temp0)';
  }

  @override
  String get searchSubtitle => 'Find the best buses for your journey';

  @override
  String get passengers => 'Passengers';

  @override
  String get quickOptions => 'Quick Options';

  @override
  String get today => 'Today';

  @override
  String get tomorrow => 'Tomorrow';

  @override
  String get thisWeekend => 'This Weekend';

  @override
  String get fromToDifferent => 'From and To cities must be different.';

  @override
  String get trustSafe => 'Safe & Secure\nBooking';

  @override
  String get trustWideRange => 'Wide Range\nof Buses';

  @override
  String get trustBestPrices => 'Best Prices\n& Offers';

  @override
  String get pickBusFirst => 'Please search and pick a bus first.';

  @override
  String maxSeatsSelected(String max) {
    return 'Maximum $max seats can be selected';
  }

  @override
  String get selectAtLeastOneSeat => 'Please select at least 1 seat';

  @override
  String get loginToBookSeats => 'Please login to book seats';

  @override
  String totalFareSeats(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count Seats',
      one: '1 Seat',
    );
    return 'Total Fare ($_temp0)';
  }

  @override
  String get noSeatsSelected => 'No seats selected';

  @override
  String seatsList(String seats) {
    return 'Seats: $seats';
  }

  @override
  String get holding => 'Holding...';

  @override
  String get continueBtn => 'Continue';

  @override
  String get seatAvailable => 'Available';

  @override
  String get seatSelected => 'Selected';

  @override
  String get seatBooked => 'Booked';

  @override
  String get seatLadies => 'Ladies';

  @override
  String get seatSold => 'Sold';

  @override
  String get knowSeatTypes => 'Know your seat types';

  @override
  String get seatTypeHead => 'Type';

  @override
  String get seatTypeFemaleOnly => 'Available only for female passenger';

  @override
  String get seatTypeSoldFemale => 'Booked by female passenger';

  @override
  String get seatTypeFree => 'Available for all passengers';

  @override
  String get seatTypeSold => 'Booked by male passenger';

  @override
  String get seatTypeSelected => 'Selected by you';

  @override
  String get seatLayoutUnavailable =>
      'Seat layout is not available for this bus.';

  @override
  String get front => 'Front';

  @override
  String get errLoadStops => 'Could not load the stops.';

  @override
  String get boardingDropping => 'Boarding & Dropping';

  @override
  String get boardingDroppingSubtitle =>
      'Select your preferred boarding and dropping points';

  @override
  String get continueToPassengerDetails => 'Continue to Passenger Details';

  @override
  String get seats => 'Seats';

  @override
  String adultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count Adults',
      one: '1 Adult',
    );
    return '$_temp0';
  }

  @override
  String get totalFare => 'Total Fare';

  @override
  String get selectBoardingPoint => 'Select Boarding Point';

  @override
  String get whereBoard => 'Where will you board the bus?';

  @override
  String get selectDroppingPoint => 'Select Dropping Point';

  @override
  String get whereGetDown => 'Where will you get down from the bus?';

  @override
  String plusNDay(String days) {
    return '+$days Day';
  }

  @override
  String errPassengerName(String n) {
    return 'Enter the full name of passenger $n';
  }

  @override
  String errPassengerAge(String n) {
    return 'Enter a valid age for passenger $n';
  }

  @override
  String get errValidMobile => 'Enter a valid 10-digit mobile number';

  @override
  String get errValidEmail => 'Enter a valid email';

  @override
  String get savedTravellers => 'Saved Travellers';

  @override
  String nameMe(String name) {
    return '$name (Me)';
  }

  @override
  String get alreadyAdded => 'Already added';

  @override
  String genderAgeYears(String gender, String age) {
    return '$gender • $age years';
  }

  @override
  String get passengerDetails => 'Passenger Details';

  @override
  String get passengerDetailsSubtitle =>
      'Enter passenger and contact information';

  @override
  String get fareDetails => 'Fare Details';

  @override
  String get continueToPayment => 'Continue to Payment';

  @override
  String get boarding => 'Boarding';

  @override
  String get dropping => 'Dropping';

  @override
  String passengerDetailsCount(String count) {
    return 'Passenger Details ($count)';
  }

  @override
  String passengerNSeat(String n, String seat) {
    return 'Passenger $n • Seat $seat';
  }

  @override
  String passengerN(String n) {
    return 'Passenger $n';
  }

  @override
  String get saved => 'Saved';

  @override
  String get primary => 'Primary';

  @override
  String get fullNameReq => 'Full Name *';

  @override
  String get ageReq => 'Age *';

  @override
  String get genderReq => 'Gender *';

  @override
  String get contactInformation => 'Contact Information';

  @override
  String get mobileNumberReq => 'Mobile Number *';

  @override
  String get emailForConfirmation => 'Email (for booking confirmation)';

  @override
  String get bookingOptions => 'Booking Options';

  @override
  String get whatsappDetails => 'Send booking details on WhatsApp';

  @override
  String get gstInvoice => 'I need GST invoice (Business travel)';

  @override
  String get savePassengersFuture => 'Save passengers for future bookings';

  @override
  String get genderMale => 'Male';

  @override
  String get genderFemale => 'Female';

  @override
  String get genderOther => 'Other';

  @override
  String get selectSeatsFirst => 'Please select your seats first.';

  @override
  String couponApplied(String code, String amount) {
    return '$code applied! You saved $amount';
  }

  @override
  String get enterCouponCode => 'Enter a coupon code';

  @override
  String get availableOffers => 'Available Offers';

  @override
  String get noOffersNow => 'No offers available right now.';

  @override
  String get apply => 'Apply';

  @override
  String get bookingSummary => 'Booking Summary';

  @override
  String get bookingSummarySubtitle => 'Review your booking and apply offers';

  @override
  String get totalAmount => 'Total Amount';

  @override
  String get fareRules => 'Fare Rules';

  @override
  String get proceedToPayment => 'Proceed to Payment';

  @override
  String get edit => 'Edit';

  @override
  String get applyCouponOffer => 'Apply Coupon / Offer';

  @override
  String get enterCouponHint => 'Enter coupon code';

  @override
  String get remove => 'Remove';

  @override
  String get viewAllOffers => 'View all offers >';

  @override
  String seatFareCalc(String price, String count) {
    return 'Seat Fare ($price × $count)';
  }

  @override
  String get convenienceFee => 'Convenience Fee';

  @override
  String offerDiscountCode(String code) {
    return 'Offer Discount ($code)';
  }

  @override
  String get totalPayableAmount => 'Total Payable Amount';

  @override
  String get freeCancellation => 'Free Cancellation';

  @override
  String cancelUpToRefund(String hours) {
    return 'Cancel up to $hours hours before departure and get the fare refunded.';
  }

  @override
  String get selectSeatsAddPassengers =>
      'Please select seats and add passenger details first.';

  @override
  String get selectSeatsAgain => 'Select seats again';

  @override
  String get ok => 'OK';

  @override
  String get paymentReceived => 'Payment received';

  @override
  String paymentNotConfirmed(String error, String paymentId) {
    return 'We could not confirm your booking yet ($error). If money was deducted, it will be confirmed or refunded automatically. Check My Bookings or contact support with payment ID $paymentId.';
  }

  @override
  String get paymentCancelledSeats =>
      'Payment cancelled. Your seats stay reserved for a few minutes – tap Pay to try again.';

  @override
  String paymentFailedMsg(String message) {
    return 'Payment failed: $message';
  }

  @override
  String get pleaseTryAgain => 'please try again';

  @override
  String get payMethodUpiDesc => 'Pay using Google Pay, PhonePe, Paytm, etc.';

  @override
  String get payMethodCard => 'Credit / Debit Card';

  @override
  String get payMethodCardDesc => 'Visa, Mastercard, Rupay & more';

  @override
  String get payMethodNetBanking => 'Net Banking';

  @override
  String get payMethodNetBankingDesc => 'All major banks supported';

  @override
  String get payMethodWallets => 'Wallets';

  @override
  String get payMethodWalletsDesc => 'Paytm, Amazon Pay, Mobikwik & more';

  @override
  String get payment => 'Payment';

  @override
  String get paymentSubtitle => 'Complete your booking securely';

  @override
  String get totalPayable => 'Total Payable';

  @override
  String get securePayment => 'Secure Payment';

  @override
  String get pleaseWaitDots => 'Please wait...';

  @override
  String payAmount(String amount) {
    return 'Pay $amount';
  }

  @override
  String get viewDetails => 'View Details >';

  @override
  String get seatFare => 'Seat Fare';

  @override
  String discountCode(String code) {
    return 'Discount ($code)';
  }

  @override
  String get selectPaymentMethod => 'Select Payment Method';

  @override
  String get recommended => 'Recommended';

  @override
  String get securePayment100 => '100% Secure Payment';

  @override
  String get paymentProtected =>
      'Your payment is protected with industry standard encryption.';

  @override
  String get goToHome => 'Go to Home';

  @override
  String get bookingConfirmedExcl => 'Booking Confirmed!';

  @override
  String get ticketBookedSuccess =>
      'Your bus ticket has been booked successfully.';

  @override
  String bookingIdValue(String id) {
    return 'Booking ID: $id';
  }

  @override
  String get duration => 'Duration';

  @override
  String get totalPaid => 'Total Paid';

  @override
  String get eTicketGenerated => 'E-Ticket Generated';

  @override
  String get tapViewETicket => 'Tap here to view your E-Ticket & QR pass';

  @override
  String get downloadTicketPdf => 'Download Ticket (PDF)';

  @override
  String get shareOnWhatsApp => 'Share on WhatsApp';

  @override
  String get tripDetails => 'Trip Details';

  @override
  String get boardingPoint => 'Boarding Point';

  @override
  String get droppingPoint => 'Dropping Point';

  @override
  String get whatsNext => 'What\'s Next?';

  @override
  String get getTravelUpdates => 'Get Travel Updates';

  @override
  String get realTimeAlerts => 'Real-time alerts on trip';

  @override
  String get viewETicket => 'View E-Ticket';

  @override
  String get qrPassRules => 'QR pass & rules';

  @override
  String get eTicket => 'E-Ticket';

  @override
  String get bookingConfirmedTick => '✓ Booking Confirmed';

  @override
  String get share => 'Share';

  @override
  String get downloadPdf => 'Download\nPDF';

  @override
  String get addToCalendar => 'Add to\nCalendar';

  @override
  String get goToMyBookings => 'Go to My Bookings';

  @override
  String get bookingIdPnr => 'Booking ID (PNR)';

  @override
  String get scanForCheckIn => 'Scan for Check-in';

  @override
  String get paymentSuccessful => 'Payment Successful';

  @override
  String get bookingValidForTravel =>
      'Your booking is confirmed and ticket is valid for travel.';

  @override
  String get importantInstructions => 'Important Instructions';

  @override
  String get instrCarryId =>
      'Carry a valid Govt. ID (Aadhaar, PAN, DL, etc.) during travel.';

  @override
  String get instrReachEarly =>
      'Reach the boarding point at least 15–20 minutes before departure.';

  @override
  String get instrShowTicket =>
      'Show this e-ticket (printed or on mobile) to the bus staff during boarding.';

  @override
  String get instrCancellation =>
      'Cancellation is allowed up to 4 hours before departure.';

  @override
  String get all => 'All';

  @override
  String noBookingsInTab(String tab) {
    return 'No $tab bookings.';
  }

  @override
  String get myBookingsSubtitle =>
      'Manage your bus tickets, cancel or download';

  @override
  String get viewFullHistory => 'View Full Booking History';

  @override
  String get noBookingsYetLong =>
      'No bookings yet. Your tickets will show here after you book a bus.';

  @override
  String get loadMore => 'Load more';

  @override
  String get refunded => 'Refunded';

  @override
  String get viewTicket => 'View Ticket';

  @override
  String get cancel => 'Cancel';

  @override
  String get cancellationWindowClosed =>
      'Cancellation window has closed for this trip. Please contact support.';

  @override
  String get downloadPdf1 => 'Download PDF';

  @override
  String get bookingHistory => 'Booking History';

  @override
  String get bookingHistorySubtitle =>
      'Your complete travel and booking records';

  @override
  String get searchHistoryHint => 'Search by Booking ID, Route or Operator';

  @override
  String get filter => 'Filter';

  @override
  String get totalBookings => 'Total Bookings';

  @override
  String get allBookingHistory => 'All Booking History';

  @override
  String get newestFirst => '↑↓ Newest First v';

  @override
  String get oldestFirst => '↑↓ Oldest First v';

  @override
  String get noBookingsYet => 'No bookings yet.';

  @override
  String get noBookingsMatch => 'No bookings match your search.';

  @override
  String seatsInline(String seats) {
    return 'Seats: $seats   ';
  }

  @override
  String passengersInline(String count) {
    return 'Passengers: $count   ';
  }

  @override
  String get historyFooter =>
      'Booking history shows your past, upcoming and cancelled bookings with payment and refund details.';

  @override
  String get cannotCancelOnline =>
      'This booking can no longer be cancelled online. Please contact support.';

  @override
  String get cancelBookingQ => 'Cancel Booking?';

  @override
  String pnrSeatsLine(String pnr, String seats) {
    return 'PNR $pnr • Seats $seats';
  }

  @override
  String get refundAmount => 'Refund amount';

  @override
  String get refundNote =>
      'Convenience fee is not refunded. The refund goes to your original payment method in 5–7 working days.';

  @override
  String get reasonOptional => 'Reason (optional)';

  @override
  String get keepBooking => 'Keep Booking';

  @override
  String get cancelBooking => 'Cancel Booking';

  @override
  String bookingCancelledRefund(String amount) {
    return 'Booking cancelled. $amount will be refunded in 5–7 working days.';
  }

  @override
  String get bookingCancelled => 'Booking cancelled.';

  @override
  String get errTicketPdf =>
      'Could not create the ticket PDF. Please try again.';

  @override
  String get errShareMenu => 'Could not open the share menu.';

  @override
  String get tripTimeUnavailable =>
      'Trip time is not available for this ticket.';

  @override
  String get noCalendarApp => 'No calendar app found on this phone.';

  @override
  String get profileUpdated => 'Profile updated';

  @override
  String get takePhoto => 'Take Photo';

  @override
  String get chooseFromGallery => 'Choose from Gallery';

  @override
  String get removePhoto => 'Remove Photo';

  @override
  String get photoRemoved => 'Profile photo removed';

  @override
  String get photoUpdated => 'Profile photo updated';

  @override
  String get myProfile => 'My Profile';

  @override
  String get myProfileSubtitle =>
      'Manage your account, bookings and preferences';

  @override
  String get mobileNotAdded => 'Mobile number not added';

  @override
  String get editProfile => 'Edit Profile';

  @override
  String get personalInformation => 'Personal Information';

  @override
  String get personalInfoProfileSub =>
      'Update your name, mobile, email and more';

  @override
  String get savedPassengers => 'Saved Passengers';

  @override
  String savedTravellersCount(String count) {
    return '$count saved travellers';
  }

  @override
  String get manageFrequentTravellers => 'Manage frequent travellers';

  @override
  String get savedAddresses => 'Saved Addresses';

  @override
  String savedAddressesCount(String count) {
    return '$count saved addresses';
  }

  @override
  String get manageLocations => 'Manage your boarding & dropping locations';

  @override
  String get paymentMethods => 'Payment Methods';

  @override
  String get paymentMethodsSub => 'UPI, Cards, Net Banking and Wallets';

  @override
  String get appSettings => 'App Settings';

  @override
  String get appSettingsSub => 'Notifications, language, theme and more';

  @override
  String get helpSupportSub => 'Get help, raise a request or chat with us';

  @override
  String get termsPolicies => 'Terms & Policies';

  @override
  String get termsPoliciesSub =>
      'Privacy Policy, Terms of Use, Cancellation Policy';

  @override
  String get logout => 'Logout';

  @override
  String get logoutSub => 'Sign out from your account';

  @override
  String addressLimit(String limit) {
    return 'You can save up to $limit addresses.';
  }

  @override
  String get addressSaved => 'Address saved';

  @override
  String get addressUpdated => 'Address updated';

  @override
  String defaultAddressSet(String title) {
    return '$title is now your default address';
  }

  @override
  String get removeAddressQ => 'Remove address?';

  @override
  String removeAddressBody(String title, String line) {
    return '$title ($line) will be removed from your saved addresses.';
  }

  @override
  String get keep => 'Keep';

  @override
  String get addressRemoved => 'Address removed';

  @override
  String get savedAddressesSub => 'Your usual boarding & dropping locations';

  @override
  String get addAddress => 'Add Address';

  @override
  String get noSavedAddresses =>
      'No saved addresses yet. Add your home, office or hostel to find nearby boarding points faster.';

  @override
  String get defaultBadge => 'Default';

  @override
  String get setAsDefault => 'Set as default';

  @override
  String get errAddressName => 'Give this address a name, e.g. Hostel';

  @override
  String get errAddressLine => 'Enter the address (house / street / area)';

  @override
  String get errCity => 'Enter the city';

  @override
  String get errPinCode => 'PIN code must be 6 digits';

  @override
  String get editAddress => 'Edit Address';

  @override
  String get addressNameField => 'Address name *  (e.g. Hostel)';

  @override
  String get addressLineField => 'House / Street / Area *';

  @override
  String get landmark => 'Landmark';

  @override
  String get cityReq => 'City *';

  @override
  String get pinCode => 'PIN code';

  @override
  String get state => 'State';

  @override
  String get makeDefaultAddress => 'Make this my default address';

  @override
  String get saving => 'Saving...';

  @override
  String get saveAddress => 'Save Address';

  @override
  String passengerLimit(String limit) {
    return 'You can save up to $limit passengers.';
  }

  @override
  String get passengerSaved => 'Passenger saved';

  @override
  String get passengerUpdated => 'Passenger updated';

  @override
  String get removePassengerQ => 'Remove passenger?';

  @override
  String removePassengerBody(String name) {
    return '$name will be removed from your saved passengers.';
  }

  @override
  String get passengerRemoved => 'Passenger removed';

  @override
  String get savedPassengersSub =>
      'Manage frequent travellers for faster booking';

  @override
  String get addPassenger => 'Add Passenger';

  @override
  String get noSavedPassengers =>
      'No saved passengers yet. Add family and friends you travel with to fill their details in one tap.';

  @override
  String get meBadge => 'Me';

  @override
  String get errFullName => 'Enter the full name';

  @override
  String get errValidAge => 'Enter a valid age';

  @override
  String get editPassenger => 'Edit Passenger';

  @override
  String get thisIsMe => 'This is me';

  @override
  String get savePassenger => 'Save Passenger';

  @override
  String get enterYourFirstName => 'Enter your first name';

  @override
  String get firstNameReq => 'First Name *';

  @override
  String get mobileForBookings => 'Mobile Number (for bookings)';

  @override
  String get email => 'Email';

  @override
  String get gender => 'Gender';

  @override
  String get dateOfBirth => 'Date of Birth';

  @override
  String get selectDate => 'Select date';

  @override
  String get saveChanges => 'Save Changes';

  @override
  String minBooking(String amount) {
    return 'Min booking $amount';
  }

  @override
  String validTill(String date) {
    return 'Valid till $date';
  }

  @override
  String get newUsersOnly => 'New users only';

  @override
  String get offersCoupons => 'Offers & Coupons';

  @override
  String get offersSub => 'Save more on every bus ticket booking';

  @override
  String get noOffersCheckBack =>
      'No offers right now. Check back soon for new deals!';

  @override
  String codeValue(String code) {
    return 'Code: $code';
  }

  @override
  String couponCopied(String code) {
    return 'Coupon $code copied!';
  }

  @override
  String get referEarn100 => 'Refer & Earn ₹100';

  @override
  String get inviteFriendsDesc =>
      'Invite your friends to LazyBus and earn ₹100 on their first booking.';

  @override
  String get inviteFriendsNow => 'Invite Friends Now';

  @override
  String get notifTabBookings => 'Bookings';

  @override
  String get notifTabUpdates => 'Updates';

  @override
  String get yesterday => 'Yesterday';

  @override
  String get earlier => 'Earlier';

  @override
  String get notifications => 'Notifications';

  @override
  String get notificationsSub => 'Booking updates and promotional offers';

  @override
  String get noNotificationsYet =>
      'No notifications yet. Booking updates and offers will show here.';

  @override
  String get markAllRead => 'Mark all as read';

  @override
  String get errLoadReferral => 'Could not load your referral details.';

  @override
  String get inviteCopied =>
      'Invite message copied! Paste it in WhatsApp, Telegram or any app.';

  @override
  String get enterFriendsCode => 'Enter a friend\'s code';

  @override
  String get enterReferralCode => 'Enter the referral code.';

  @override
  String get codeAppliedReward =>
      'Code applied! You both get the reward after your first trip.';

  @override
  String get errApplyCode => 'Could not apply the code.';

  @override
  String get applying => 'Applying…';

  @override
  String get referSub =>
      'Invite your friends, they book and you both earn rewards!';

  @override
  String get inviteEarnRewards => 'Invite Friends &\nEarn Rewards!';

  @override
  String get get100PerFriend =>
      'Get ₹100 for every friend who completes their first bus trip.';

  @override
  String get yourReferralCode => 'Your Referral Code';

  @override
  String get referralCodeCopied => 'Referral code copied!';

  @override
  String get yourEarnings => 'Your Earnings';

  @override
  String get shareLink => 'Link';

  @override
  String get shareContacts => 'Contacts';

  @override
  String get shareMore => 'More';

  @override
  String get haveReferralCode => 'Have a friend\'s referral code? Enter it';

  @override
  String joinedWithCode(String name) {
    return 'Joined with $name\'s code';
  }

  @override
  String tapToRetry(String error) {
    return '$error  Tap to retry.';
  }

  @override
  String get howItWorks => 'How It Works?';

  @override
  String get stepInvite => '1. Invite';

  @override
  String get stepInviteDesc => 'Share your referral code or link';

  @override
  String get stepFriendBooks => '2. Friend Books';

  @override
  String get stepFriendBooksDesc => 'Friend completes first bus trip';

  @override
  String get stepEarn => '3. Earn Rewards';

  @override
  String bothGetReward(String reward) {
    return 'You both get ₹$reward';
  }

  @override
  String get yourReferralStats => 'Your Referral Stats';

  @override
  String get friendsInvited => 'Friends Invited';

  @override
  String get tripsDone => 'Trips Done';

  @override
  String get totalEarned => 'Total Earned';

  @override
  String get rewardsHistory => 'Rewards History';

  @override
  String get noRewardsYet => 'No rewards yet. Invite a friend to get started!';

  @override
  String get thisDevice => 'This device';

  @override
  String get sessionActive => 'Active';

  @override
  String get sessionExpired => 'Expired';

  @override
  String get loggedOut => 'Logged out';

  @override
  String get loginActivity => 'Login Activity';

  @override
  String get loginActivitySheetSub =>
      'Devices that signed in to your account recently';

  @override
  String get deviceLoggedOut => 'That device has been logged out.';

  @override
  String get logOut => 'Log out';

  @override
  String loggedOutOthers(String count) {
    return 'Logged out of $count other device(s).';
  }

  @override
  String get logOutAllOthers => 'Log out of all other devices';

  @override
  String get fontSmall => 'Small';

  @override
  String get fontMedium => 'Medium';

  @override
  String get fontLarge => 'Large';

  @override
  String get language => 'Language';

  @override
  String get languageSub => 'Choose your preferred language';

  @override
  String get languageNotSaved =>
      'Language changed on this phone, but it could not be saved to your account.';

  @override
  String get fontSize => 'Font Size';

  @override
  String get fontPreview => 'Book your bus ticket in a few taps';

  @override
  String get fontNotSaved =>
      'Font size changed on this phone, but it could not be saved to your account.';

  @override
  String get settings => 'Settings';

  @override
  String get settingsSub => 'Manage your app preferences';

  @override
  String get account => 'Account';

  @override
  String get personalInfoSub => 'View and update your personal details';

  @override
  String get manageFrequentTravelers => 'Manage your frequent travelers';

  @override
  String get appPreferences => 'App Preferences';

  @override
  String get theme => 'Theme';

  @override
  String get themeSub => 'Light / Dark mode';

  @override
  String get fontSizeSub => 'Adjust text size for better readability';

  @override
  String get pushNotifications => 'Push Notifications';

  @override
  String get pushNotificationsSub => 'Get booking updates and offers';

  @override
  String get emailNotifications => 'Email Notifications';

  @override
  String get emailNotificationsSub =>
      'Receive booking confirmations and offers';

  @override
  String get smsNotifications => 'SMS Notifications';

  @override
  String get smsNotificationsSub => 'Get important alerts on your mobile';

  @override
  String get security => 'Security';

  @override
  String get changePassword => 'Change Password';

  @override
  String get changePasswordSub => 'Update your account password';

  @override
  String get biometricLogin => 'Biometric Login';

  @override
  String get biometricLoginSub => 'Use fingerprint or face ID';

  @override
  String get loginActivitySub => 'View your recent login sessions';

  @override
  String get supportLegal => 'Support & Legal';

  @override
  String get termsSub => 'Read our terms of use';

  @override
  String get privacySub => 'How we protect your data';

  @override
  String aboutApp(String appName) {
    return 'About $appName';
  }

  @override
  String get aboutAppSub => 'App version and more information';

  @override
  String get deleteAccount => 'Delete Account';

  @override
  String get deleteAccountSub => 'Permanently remove your account and data';

  @override
  String get deleteAccountQ => 'Delete account?';

  @override
  String get deleteAccountBody =>
      'Your profile, saved passengers, saved addresses and notifications will be deleted and you will be logged out on all devices. Past tickets are kept only as anonymous records for tax and refunds. This cannot be undone.';

  @override
  String get typeDeleteToConfirm => 'Type DELETE to confirm';

  @override
  String get delete => 'Delete';

  @override
  String get accountDeleted => 'Your account has been deleted.';

  @override
  String get raiseRequest => 'Raise Request';

  @override
  String get category => 'Category';

  @override
  String get subject => 'Subject';

  @override
  String get subjectHint => 'e.g. Refund not received';

  @override
  String get describeProblem => 'Describe the problem';

  @override
  String get describeProblemHint => 'Booking number, what happened, when…';

  @override
  String get subjectMin => 'Subject must be at least 5 characters.';

  @override
  String get describeMin =>
      'Please describe the problem (at least 10 characters).';

  @override
  String requestRaised(String ticketNo) {
    return 'Request $ticketNo raised. Our team will get back to you shortly.';
  }

  @override
  String get sending => 'Sending…';

  @override
  String get submit => 'Submit';

  @override
  String couldNotOpen(String what) {
    return 'Could not open $what on this phone.';
  }

  @override
  String get theDialer => 'the dialer';

  @override
  String get yourEmailApp => 'your email app';

  @override
  String get sendFeedback => 'Send Feedback';

  @override
  String get feedbackHint => 'Share your experience or suggestions...';

  @override
  String get feedbackMin =>
      'Please write a little more (at least 5 characters).';

  @override
  String get thanksFeedback => 'Thanks for your feedback!';

  @override
  String get faqTitle => 'Frequently Asked Questions';

  @override
  String get helpSupportHeaderSub => 'We\'re here to help you, anytime!';

  @override
  String get howCanWeHelp => 'How can we help you?';

  @override
  String get helpCardSub =>
      'Get support for booking, payments, refunds and more.';

  @override
  String get callUs => 'Call Us';

  @override
  String get chatWithUs => 'Chat with us';

  @override
  String get emailUs => 'Email Us';

  @override
  String get liveChat => 'Live Chat';

  @override
  String get comingSoonShort => 'Coming soon';

  @override
  String get faqsTitle => 'Frequently Asked Questions (FAQs)';

  @override
  String get myRequests => 'My Requests';

  @override
  String get myRequestsHelpSub => 'Track replies on your support requests';

  @override
  String get sendFeedbackSub => 'Share your experience and suggestions';

  @override
  String get aboutUs => 'About Us';

  @override
  String knowMoreAbout(String appName) {
    return 'Know more about $appName';
  }

  @override
  String get privacyHelpSub => 'How we collect, use and protect your data';

  @override
  String termsHelpSub(String appName) {
    return 'Rules and guidelines for using $appName';
  }

  @override
  String get stillNeedHelp => 'Still need help?';

  @override
  String get stillNeedHelpSub =>
      'Raise a support request and our team will get back shortly.';

  @override
  String get myRequestsSub => 'Track your support requests';

  @override
  String get noRequestsYet => 'No requests yet';

  @override
  String get noRequestsSub =>
      'Raise a request for any booking, payment or refund problem.';

  @override
  String get loadingDots => 'Loading…';

  @override
  String repliesCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count replies',
      one: '1 reply',
    );
    return '$_temp0';
  }

  @override
  String get writeMessageFirst => 'Write a message first.';

  @override
  String raisedOn(String date) {
    return 'Raised $date';
  }

  @override
  String bookingNoValue(String no) {
    return 'Booking $no';
  }

  @override
  String get supportWillReply =>
      'Our support team will reply here. You will also get a notification.';

  @override
  String get lazyBusSupport => 'LazyBus Support';

  @override
  String get you => 'You';

  @override
  String get requestClosed =>
      'This request is closed. Raise a new one if you still need help.';

  @override
  String get writeReply => 'Write a reply…';

  @override
  String lastUpdated(String date) {
    return 'Last updated $date';
  }

  @override
  String get cancellationPolicy => 'Cancellation Policy';

  @override
  String get contactUs => 'Contact Us';

  @override
  String staticPrivacyBody(String appName) {
    return '$appName respects your privacy. We collect only the details needed to book bus tickets, send boarding alerts, and process refunds securely.\n\n• Phone number & email are used for OTP login and ticket delivery.\n• Payment information is processed through encrypted gateways.\n• We never sell or share your personal details with third parties.';
  }

  @override
  String staticTermsBody(String appName) {
    return 'Welcome to $appName.\n\n• Passengers must carry a valid Govt. photo ID during bus travel.\n• Reach your boarding point 15–20 minutes prior to departure.\n• Free cancellation is allowed up to 4 hours before departure unless specified otherwise by the bus operator.';
  }

  @override
  String staticAboutBody(
    String appName,
    String company,
    String email,
    String phone,
  ) {
    return '$appName by $company makes intercity bus travel across India simple, fast, and reliable.\n\nSearch buses, pick your preferred seats, choose convenient boarding & dropping points, apply coupons, and get instant E-Tickets.\n\nSupport: $email\nPhone: $phone';
  }

  @override
  String get pmCouldNotOpenTicket => 'Could not open the ticket.';

  @override
  String get pmRefundDetails => 'Refund details';

  @override
  String get pmPaymentDetails => 'Payment details';

  @override
  String get pmStatus => 'Status';

  @override
  String get pmFailed => 'Failed';

  @override
  String get pmSuccessful => 'Successful';

  @override
  String get pmMethod => 'Method';

  @override
  String get pmDate => 'Date';

  @override
  String get pmTrip => 'Trip';

  @override
  String get pmTravelDate => 'Travel date';

  @override
  String get pmBooking => 'Booking';

  @override
  String get pmPnr => 'PNR';

  @override
  String get pmReference => 'Reference';

  @override
  String get pmReferenceCopied => 'Reference copied';

  @override
  String get pmRefundNote =>
      'Refunds reach your original payment method in 5–7 working days. If it has not arrived after that, share this reference with your bank or with us.';

  @override
  String get pmViewTicket => 'View ticket';

  @override
  String get pmRefund => 'Refund';

  @override
  String get pmPaid => 'Paid';

  @override
  String pmEntryLine(String kind, String method, String date) {
    return '$kind via $method • $date';
  }

  @override
  String get pmSubtitle => 'How you pay, and your payments & refunds';

  @override
  String get pmPayYourWay => 'Pay your way at checkout';

  @override
  String get pmUpi => 'UPI';

  @override
  String get pmCards => 'Cards';

  @override
  String get pmNetBanking => 'Net Banking';

  @override
  String get pmWallets => 'Wallets';

  @override
  String get pmSecureNote =>
      'Payments are processed securely by Razorpay. LazyBus never stores your card or UPI details, so there is nothing saved here to remove.';

  @override
  String get pmTotalPaid => 'Total paid';

  @override
  String get pmTotalRefunded => 'Total refunded';

  @override
  String get pmHistory => 'Payment History';

  @override
  String get pmPayments => 'Payments';

  @override
  String get pmRefunds => 'Refunds';

  @override
  String get pmNoRefunds => 'No refunds yet.';

  @override
  String get pmNoPayments =>
      'No payments yet. Your ticket payments will show here.';

  @override
  String get pmMethodCard => 'Card';

  @override
  String get pmMethodWallet => 'Wallet';

  @override
  String get pmMethodCash => 'Cash';

  @override
  String get pmMethodOnline => 'Online';

  @override
  String pmBookingNo(String no) {
    return 'Booking $no';
  }

  @override
  String get lcSubtitle => 'Ask us anything about your trip';

  @override
  String lcChatLine(String no, String status) {
    return 'Chat $no • $status';
  }

  @override
  String get lcGreeting =>
      'Hi! 👋 This is LazyBus Support. Tell us how we can help — booking, payment, refund or your trip. Our team will reply here as soon as possible.';

  @override
  String get lcWaiting =>
      'Waiting for our team… You will also get a notification when we reply.';

  @override
  String get lcNewChat => 'Start a new chat';

  @override
  String get lcResolved => 'Resolved';

  @override
  String get lcClosed => 'Closed';

  @override
  String get lcReplying => 'Support is replying';

  @override
  String get lcWaitingSupport => 'Waiting for support';

  @override
  String get lcSupportName => 'LazyBus Support';

  @override
  String get lcHintNew => 'Type to start a new chat…';

  @override
  String get lcHint => 'Type a message…';

  @override
  String get chatNow => 'Chat now';

  @override
  String get themeLightName => 'Light';

  @override
  String get themeDark => 'Dark';

  @override
  String get themeSystem => 'Phone setting';

  @override
  String get themeSystemSub => 'Light or dark, same as your phone';

  @override
  String get themeSaveFailed =>
      'Theme changed on this phone, but it could not be saved to your account.';

  @override
  String get errTryLater =>
      'Something went wrong. Please try again in a moment.';

  @override
  String get errAdminAccount =>
      'This is a LazyBus admin account. Please log in with a customer account to book tickets.';

  @override
  String get searchCity => 'Search city';

  @override
  String get noCityFound => 'No city found. Try another name.';

  @override
  String get selectCity => 'Select city';

  @override
  String get pickFromTo => 'Please choose both From and To cities.';

  @override
  String rewardPercentOf(String pct) {
    return '$pct% of the first trip';
  }

  @override
  String rewardUpTo(String max) {
    return ' (up to ₹$max)';
  }

  @override
  String referGetPerFriend(String reward) {
    return 'Get $reward for every friend who completes their first bus trip.';
  }

  @override
  String referFriendGets(String reward) {
    return 'Your friend gets $reward after their first trip.';
  }

  @override
  String youGetReward(String reward) {
    return 'You get $reward';
  }

  @override
  String referEarnReward(String reward) {
    return 'Refer & Earn $reward';
  }

  @override
  String inviteFriendsDescReward(String reward) {
    return 'Invite your friends to LazyBus and earn $reward on their first trip.';
  }

  @override
  String get referPaused =>
      'Refer & Earn is paused right now. Rewards already promised will still be given.';

  @override
  String get referTerms => 'Terms & Conditions';

  @override
  String referMinTrip(String amount) {
    return 'The first trip must cost at least ₹$amount.';
  }

  @override
  String get pressBackToExit => 'Press back again to exit';

  @override
  String get loginToBook => 'Please login first to book your ticket.';

  @override
  String get loginToContinue => 'Please login first to continue.';

  @override
  String get loginToSeeBookings => 'Please login first to see your bookings.';

  @override
  String get loginToSeeProfile => 'Please login first to see your profile.';

  @override
  String get loginMethodsTitle => 'Choose how to continue';

  @override
  String get loginSkipHint => 'You can browse buses without logging in.';

  @override
  String get useMyLocation => 'Use my current location';

  @override
  String get useMyLocationSub => 'Fill the address automatically';

  @override
  String get locating => 'Finding your location…';

  @override
  String get locationOff => 'Please turn on location (GPS) and try again.';

  @override
  String get locationDenied =>
      'Location permission is needed to fill the address. You can also type it.';

  @override
  String get locationBlocked =>
      'Location is blocked for LazyBus. Allow it in phone settings.';

  @override
  String get locationFilled =>
      'Address filled from your location. Please check it once.';

  @override
  String get locationFailed => 'Could not find your address. Please type it.';

  @override
  String get openPhoneSettings => 'Settings';

  @override
  String get logoutConfirmTitle => 'Log out?';

  @override
  String get logoutConfirmBody => 'Are you sure you want to log out?';

  @override
  String get yesLogout => 'Yes, log out';

  @override
  String get moreSection => 'More';

  @override
  String get requestCancelQ => 'Request cancellation?';

  @override
  String get cancelRequestNote =>
      'Our team will check your request. Once it is approved, the ticket is cancelled and the refund goes to your original payment method in 5–7 working days. The convenience fee is not refunded.';

  @override
  String get refundIfApproved => 'Refund if approved';

  @override
  String get sendRequest => 'Send request';

  @override
  String get cancelRequestSent =>
      'Cancellation request sent. We will tell you as soon as it is approved.';

  @override
  String get cancelPending => 'Cancellation requested';

  @override
  String get cancelPendingSub =>
      'Waiting for approval. Your ticket is still valid.';

  @override
  String get cancelRejectedTitle => 'Cancellation not approved';

  @override
  String get cancelRejectedSub => 'Your ticket is still confirmed.';

  @override
  String get withdrawRequest => 'Withdraw';

  @override
  String get withdrawRequestQ =>
      'Withdraw your cancellation request? Your ticket stays confirmed.';

  @override
  String get requestWithdrawn =>
      'Request withdrawn. Your ticket stays confirmed.';

  @override
  String get cancelRequestedBtn => 'Requested';

  @override
  String get districtWord => 'District';

  @override
  String get recommendedForYou => 'Recommended for you';

  @override
  String busesNearPlace(String place) {
    return 'Buses near $place';
  }

  @override
  String boardAt(String stop) {
    return 'Board at $stop';
  }

  @override
  String get addAddressForBuses => 'See buses near you';

  @override
  String get addAddressForBusesSub =>
      'Add your address and we will show routes from your area.';

  @override
  String get inviteLinkCopied =>
      'Invite message with the Play Store link copied.';

  @override
  String appNotInstalled(String app) {
    return '$app is not installed. Invite message copied, paste it anywhere.';
  }

  @override
  String busRunningLate(String minutes) {
    return 'Bus is running about $minutes min late';
  }

  @override
  String get tripHelp => 'Trip help';

  @override
  String get openMap => 'Open map';

  @override
  String get callPickup => 'Call pickup';

  @override
  String get driverRole => 'Driver';

  @override
  String get conductorRole => 'Conductor';

  @override
  String get callAction => 'Call';

  @override
  String nextAvailableOn(String date) {
    return 'Next bus on $date';
  }

  @override
  String noBusTryDate(String date) {
    return 'No bus on this date. Try $date';
  }

  @override
  String get cancelWhoQ => 'Which passengers are cancelling?';

  @override
  String cancelledRefundOnWay(String amount) {
    return 'Cancelled. Refund of $amount is on its way.';
  }

  @override
  String arrivesLeaves(String arrive, String leave) {
    return 'Arrives $arrive • leaves $leave';
  }

  @override
  String get loginOrSignUp => 'Login or Sign up';

  @override
  String get loginOrSignUpSub =>
      'New to LazyBus? Your account is made for you on the first login.';

  @override
  String get continueWithEmail => 'Continue with Email';

  @override
  String get completeProfileTitle => 'Almost done!';

  @override
  String get completeProfileSub =>
      'Add your name and mobile number. They go on your tickets.';

  @override
  String get mobileNumber => 'Mobile Number';

  @override
  String get verifiedTag => 'Verified';

  @override
  String get saveContinue => 'Save & Continue';

  @override
  String get useAnotherAccount => 'Use another account';
}
