import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_hi.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('hi'),
  ];

  /// No description provided for @monthsShort.
  ///
  /// In en, this message translates to:
  /// **'Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec'**
  String get monthsShort;

  /// No description provided for @weekdaysShort.
  ///
  /// In en, this message translates to:
  /// **'Mon,Tue,Wed,Thu,Fri,Sat,Sun'**
  String get weekdaysShort;

  /// No description provided for @errNoInternet.
  ///
  /// In en, this message translates to:
  /// **'No internet connection. Please check your network.'**
  String get errNoInternet;

  /// No description provided for @errServerSlow.
  ///
  /// In en, this message translates to:
  /// **'Server is taking too long. Please try again.'**
  String get errServerSlow;

  /// No description provided for @errServerUnreachable.
  ///
  /// In en, this message translates to:
  /// **'Could not reach the server. Please try again.'**
  String get errServerUnreachable;

  /// No description provided for @errSomethingWrongCode.
  ///
  /// In en, this message translates to:
  /// **'Something went wrong ({code}).'**
  String errSomethingWrongCode(String code);

  /// No description provided for @errGoogleNoAccount.
  ///
  /// In en, this message translates to:
  /// **'Google did not return your account. Please try again.'**
  String get errGoogleNoAccount;

  /// No description provided for @errGoogleUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Google login is not available right now. Please use Email.'**
  String get errGoogleUnavailable;

  /// No description provided for @errGoogleFailed.
  ///
  /// In en, this message translates to:
  /// **'Google login failed. Please try again or use Email.'**
  String get errGoogleFailed;

  /// No description provided for @errLoginFailed.
  ///
  /// In en, this message translates to:
  /// **'Login failed. Please try again.'**
  String get errLoginFailed;

  /// No description provided for @errInvalidMobile.
  ///
  /// In en, this message translates to:
  /// **'Please enter a valid 10-digit mobile number.'**
  String get errInvalidMobile;

  /// No description provided for @errWrongOtp.
  ///
  /// In en, this message translates to:
  /// **'Wrong OTP. Please check and try again.'**
  String get errWrongOtp;

  /// No description provided for @errOtpExpired.
  ///
  /// In en, this message translates to:
  /// **'This OTP has expired. Tap Resend OTP.'**
  String get errOtpExpired;

  /// No description provided for @errTooManyAttempts.
  ///
  /// In en, this message translates to:
  /// **'Too many attempts. Please try again later or use Email.'**
  String get errTooManyAttempts;

  /// No description provided for @errCheckInternet.
  ///
  /// In en, this message translates to:
  /// **'Could not reach the server. Check your internet and try again.'**
  String get errCheckInternet;

  /// No description provided for @errPhoneOtpUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Mobile OTP login is not available right now. Please use Email.'**
  String get errPhoneOtpUnavailable;

  /// No description provided for @view.
  ///
  /// In en, this message translates to:
  /// **'View'**
  String get view;

  /// No description provided for @supportCatBooking.
  ///
  /// In en, this message translates to:
  /// **'Booking'**
  String get supportCatBooking;

  /// No description provided for @supportCatPayment.
  ///
  /// In en, this message translates to:
  /// **'Payment'**
  String get supportCatPayment;

  /// No description provided for @supportCatRefund.
  ///
  /// In en, this message translates to:
  /// **'Refund'**
  String get supportCatRefund;

  /// No description provided for @supportCatCancellation.
  ///
  /// In en, this message translates to:
  /// **'Cancellation'**
  String get supportCatCancellation;

  /// No description provided for @supportCatBusService.
  ///
  /// In en, this message translates to:
  /// **'Bus service'**
  String get supportCatBusService;

  /// No description provided for @supportCatAccount.
  ///
  /// In en, this message translates to:
  /// **'Account / Login'**
  String get supportCatAccount;

  /// No description provided for @supportCatApp.
  ///
  /// In en, this message translates to:
  /// **'App problem'**
  String get supportCatApp;

  /// No description provided for @supportCatOther.
  ///
  /// In en, this message translates to:
  /// **'Other'**
  String get supportCatOther;

  /// No description provided for @statusOpen.
  ///
  /// In en, this message translates to:
  /// **'Open'**
  String get statusOpen;

  /// No description provided for @statusInProgress.
  ///
  /// In en, this message translates to:
  /// **'In progress'**
  String get statusInProgress;

  /// No description provided for @statusResolved.
  ///
  /// In en, this message translates to:
  /// **'Resolved'**
  String get statusResolved;

  /// No description provided for @statusClosed.
  ///
  /// In en, this message translates to:
  /// **'Closed'**
  String get statusClosed;

  /// No description provided for @upperDeck.
  ///
  /// In en, this message translates to:
  /// **'Upper Deck'**
  String get upperDeck;

  /// No description provided for @lowerDeck.
  ///
  /// In en, this message translates to:
  /// **'Lower Deck'**
  String get lowerDeck;

  /// No description provided for @addressHome.
  ///
  /// In en, this message translates to:
  /// **'Home'**
  String get addressHome;

  /// No description provided for @addressWork.
  ///
  /// In en, this message translates to:
  /// **'Work'**
  String get addressWork;

  /// No description provided for @addressOther.
  ///
  /// In en, this message translates to:
  /// **'Other'**
  String get addressOther;

  /// No description provided for @nearLandmark.
  ///
  /// In en, this message translates to:
  /// **'Near {landmark}'**
  String nearLandmark(String landmark);

  /// No description provided for @unknownDevice.
  ///
  /// In en, this message translates to:
  /// **'Unknown device'**
  String get unknownDevice;

  /// No description provided for @percentOff.
  ///
  /// In en, this message translates to:
  /// **'{value}% OFF'**
  String percentOff(String value);

  /// No description provided for @rupeesOff.
  ///
  /// In en, this message translates to:
  /// **'₹{value} OFF'**
  String rupeesOff(String value);

  /// No description provided for @plusDays.
  ///
  /// In en, this message translates to:
  /// **'{time} (+{days} Day)'**
  String plusDays(String time, String days);

  /// No description provided for @seatSuffix.
  ///
  /// In en, this message translates to:
  /// **' – Seat {seat}'**
  String seatSuffix(String seat);

  /// No description provided for @appTagline.
  ///
  /// In en, this message translates to:
  /// **'Book Your Journey, Hassle-Free!'**
  String get appTagline;

  /// No description provided for @reviewsCount.
  ///
  /// In en, this message translates to:
  /// **'({count} Reviews)'**
  String reviewsCount(String count);

  /// No description provided for @newBadge.
  ///
  /// In en, this message translates to:
  /// **'✨ New'**
  String get newBadge;

  /// No description provided for @plusOneDay.
  ///
  /// In en, this message translates to:
  /// **'+1 Day'**
  String get plusOneDay;

  /// No description provided for @statusUpcoming.
  ///
  /// In en, this message translates to:
  /// **'Upcoming'**
  String get statusUpcoming;

  /// No description provided for @statusTravelled.
  ///
  /// In en, this message translates to:
  /// **'Travelled'**
  String get statusTravelled;

  /// No description provided for @statusCompleted.
  ///
  /// In en, this message translates to:
  /// **'Completed'**
  String get statusCompleted;

  /// No description provided for @statusCancelled.
  ///
  /// In en, this message translates to:
  /// **'Cancelled'**
  String get statusCancelled;

  /// No description provided for @comingSoon.
  ///
  /// In en, this message translates to:
  /// **'{what} is coming soon.'**
  String comingSoon(String what);

  /// No description provided for @thisFeature.
  ///
  /// In en, this message translates to:
  /// **'This feature'**
  String get thisFeature;

  /// No description provided for @couldNotLoadCities.
  ///
  /// In en, this message translates to:
  /// **'Could not load cities.'**
  String get couldNotLoadCities;

  /// No description provided for @tryAgain.
  ///
  /// In en, this message translates to:
  /// **'Try again'**
  String get tryAgain;

  /// No description provided for @noRoutesRunning.
  ///
  /// In en, this message translates to:
  /// **'No routes are running right now.'**
  String get noRoutesRunning;

  /// No description provided for @navHome.
  ///
  /// In en, this message translates to:
  /// **'Home'**
  String get navHome;

  /// No description provided for @navSearch.
  ///
  /// In en, this message translates to:
  /// **'Search'**
  String get navSearch;

  /// No description provided for @navMyBookings.
  ///
  /// In en, this message translates to:
  /// **'My Bookings'**
  String get navMyBookings;

  /// No description provided for @navOffers.
  ///
  /// In en, this message translates to:
  /// **'Offers'**
  String get navOffers;

  /// No description provided for @navProfile.
  ///
  /// In en, this message translates to:
  /// **'Profile'**
  String get navProfile;

  /// No description provided for @splashFastBooking.
  ///
  /// In en, this message translates to:
  /// **'Fast\nBooking'**
  String get splashFastBooking;

  /// No description provided for @splashSecurePayments.
  ///
  /// In en, this message translates to:
  /// **'Secure\nPayments'**
  String get splashSecurePayments;

  /// No description provided for @splashExcitingOffers.
  ///
  /// In en, this message translates to:
  /// **'Exciting\nOffers'**
  String get splashExcitingOffers;

  /// No description provided for @splashSupport.
  ///
  /// In en, this message translates to:
  /// **'24×7\nSupport'**
  String get splashSupport;

  /// No description provided for @splashCoaches.
  ///
  /// In en, this message translates to:
  /// **'Pan-India AC & Sleeper Coaches'**
  String get splashCoaches;

  /// No description provided for @loading.
  ///
  /// In en, this message translates to:
  /// **'Loading...'**
  String get loading;

  /// No description provided for @skip.
  ///
  /// In en, this message translates to:
  /// **'Skip'**
  String get skip;

  /// No description provided for @onbTravelSmart.
  ///
  /// In en, this message translates to:
  /// **'Travel Smart\nTravel Better'**
  String get onbTravelSmart;

  /// No description provided for @onbBookAnytime.
  ///
  /// In en, this message translates to:
  /// **'Book Bus Tickets Anytime,\nAnywhere in India'**
  String get onbBookAnytime;

  /// No description provided for @onbSafeJourneys.
  ///
  /// In en, this message translates to:
  /// **'Safe, Comfortable & On-Time Bus Journeys'**
  String get onbSafeJourneys;

  /// No description provided for @onbFastBooking.
  ///
  /// In en, this message translates to:
  /// **'Fast Booking in Seconds'**
  String get onbFastBooking;

  /// No description provided for @onbSecureTransactions.
  ///
  /// In en, this message translates to:
  /// **'Secure & Reliable Transactions'**
  String get onbSecureTransactions;

  /// No description provided for @onbOffers.
  ///
  /// In en, this message translates to:
  /// **'Exciting Offers & Discounts'**
  String get onbOffers;

  /// No description provided for @onbSupport.
  ///
  /// In en, this message translates to:
  /// **'24×7 Customer Support'**
  String get onbSupport;

  /// No description provided for @onbBusTicket.
  ///
  /// In en, this message translates to:
  /// **'Bus Ticket'**
  String get onbBusTicket;

  /// No description provided for @bookingConfirmed.
  ///
  /// In en, this message translates to:
  /// **'Booking Confirmed'**
  String get bookingConfirmed;

  /// No description provided for @onbEasyConvenient.
  ///
  /// In en, this message translates to:
  /// **'Easy & Convenient'**
  String get onbEasyConvenient;

  /// No description provided for @onbBooking.
  ///
  /// In en, this message translates to:
  /// **'Booking'**
  String get onbBooking;

  /// No description provided for @onbYourJourney.
  ///
  /// In en, this message translates to:
  /// **'Your Journey'**
  String get onbYourJourney;

  /// No description provided for @onbOurPriority.
  ///
  /// In en, this message translates to:
  /// **'Our Priority'**
  String get onbOurPriority;

  /// No description provided for @onbExploreIndia.
  ///
  /// In en, this message translates to:
  /// **'Explore India with {appName} ❤️'**
  String onbExploreIndia(String appName);

  /// No description provided for @onbLetsGetStarted.
  ///
  /// In en, this message translates to:
  /// **'Let\'s Get Started!'**
  String get onbLetsGetStarted;

  /// No description provided for @onbFirstTicket.
  ///
  /// In en, this message translates to:
  /// **'Book your first bus ticket\nand start your journey today.'**
  String get onbFirstTicket;

  /// No description provided for @getStarted.
  ///
  /// In en, this message translates to:
  /// **'Get Started'**
  String get getStarted;

  /// No description provided for @skipForNow.
  ///
  /// In en, this message translates to:
  /// **'Skip for Now'**
  String get skipForNow;

  /// No description provided for @forgotPassword.
  ///
  /// In en, this message translates to:
  /// **'Forgot Password'**
  String get forgotPassword;

  /// No description provided for @forgotSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Reset your password via OTP verification'**
  String get forgotSubtitle;

  /// No description provided for @accountRecovery.
  ///
  /// In en, this message translates to:
  /// **'Account Recovery'**
  String get accountRecovery;

  /// No description provided for @forgotHint.
  ///
  /// In en, this message translates to:
  /// **'Enter your registered mobile number or email address to receive an OTP.'**
  String get forgotHint;

  /// No description provided for @mobileOrEmail.
  ///
  /// In en, this message translates to:
  /// **'Mobile number or Email'**
  String get mobileOrEmail;

  /// No description provided for @sendRecoveryOtp.
  ///
  /// In en, this message translates to:
  /// **'Send Recovery OTP'**
  String get sendRecoveryOtp;

  /// No description provided for @sendingOtpTo.
  ///
  /// In en, this message translates to:
  /// **'Sending OTP to +91 {phone}…'**
  String sendingOtpTo(String phone);

  /// No description provided for @errInvalidEmail.
  ///
  /// In en, this message translates to:
  /// **'Please enter a valid email address.'**
  String get errInvalidEmail;

  /// No description provided for @enterMobileNumber.
  ///
  /// In en, this message translates to:
  /// **'Enter Mobile Number'**
  String get enterMobileNumber;

  /// No description provided for @otpWillBeSent.
  ///
  /// In en, this message translates to:
  /// **'We will send a 6-digit OTP to verify your number'**
  String get otpWillBeSent;

  /// No description provided for @sendOtp.
  ///
  /// In en, this message translates to:
  /// **'Send OTP'**
  String get sendOtp;

  /// No description provided for @loginWithEmail.
  ///
  /// In en, this message translates to:
  /// **'Login with Email'**
  String get loginWithEmail;

  /// No description provided for @sendEmailOtp.
  ///
  /// In en, this message translates to:
  /// **'Send Email OTP'**
  String get sendEmailOtp;

  /// No description provided for @login.
  ///
  /// In en, this message translates to:
  /// **'Login'**
  String get login;

  /// No description provided for @register.
  ///
  /// In en, this message translates to:
  /// **'Register'**
  String get register;

  /// No description provided for @welcomeBack.
  ///
  /// In en, this message translates to:
  /// **'Welcome Back!'**
  String get welcomeBack;

  /// No description provided for @loginSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Login to book your next journey'**
  String get loginSubtitle;

  /// No description provided for @loginWithMobile.
  ///
  /// In en, this message translates to:
  /// **'Login with Mobile Number'**
  String get loginWithMobile;

  /// No description provided for @otpOnPhone.
  ///
  /// In en, this message translates to:
  /// **'Get OTP on your phone'**
  String get otpOnPhone;

  /// No description provided for @otpOnEmail.
  ///
  /// In en, this message translates to:
  /// **'Get OTP on your email'**
  String get otpOnEmail;

  /// No description provided for @continueWithGoogle.
  ///
  /// In en, this message translates to:
  /// **'Continue with Google'**
  String get continueWithGoogle;

  /// No description provided for @quickSecureLogin.
  ///
  /// In en, this message translates to:
  /// **'Quick & Secure Login'**
  String get quickSecureLogin;

  /// No description provided for @createAccount.
  ///
  /// In en, this message translates to:
  /// **'Create Account'**
  String get createAccount;

  /// No description provided for @registerSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Register to start booking bus tickets'**
  String get registerSubtitle;

  /// No description provided for @firstName.
  ///
  /// In en, this message translates to:
  /// **'First Name'**
  String get firstName;

  /// No description provided for @lastName.
  ///
  /// In en, this message translates to:
  /// **'Last Name'**
  String get lastName;

  /// No description provided for @emailAddress.
  ///
  /// In en, this message translates to:
  /// **'Email Address'**
  String get emailAddress;

  /// No description provided for @phoneNumber.
  ///
  /// In en, this message translates to:
  /// **'Phone Number'**
  String get phoneNumber;

  /// No description provided for @sendingOtp.
  ///
  /// In en, this message translates to:
  /// **'Sending OTP...'**
  String get sendingOtp;

  /// No description provided for @registerVerifyOtp.
  ///
  /// In en, this message translates to:
  /// **'Register & Verify OTP'**
  String get registerVerifyOtp;

  /// No description provided for @enterFirstName.
  ///
  /// In en, this message translates to:
  /// **'Please enter your first name.'**
  String get enterFirstName;

  /// No description provided for @enterTenDigitMobile.
  ///
  /// In en, this message translates to:
  /// **'Please enter a 10-digit mobile number.'**
  String get enterTenDigitMobile;

  /// No description provided for @or.
  ///
  /// In en, this message translates to:
  /// **'OR'**
  String get or;

  /// No description provided for @dataSafe.
  ///
  /// In en, this message translates to:
  /// **'Your data is safe with us'**
  String get dataSafe;

  /// No description provided for @neverShare.
  ///
  /// In en, this message translates to:
  /// **'We never share your information'**
  String get neverShare;

  /// No description provided for @agreePrefix.
  ///
  /// In en, this message translates to:
  /// **'By continuing, you agree to our '**
  String get agreePrefix;

  /// No description provided for @and.
  ///
  /// In en, this message translates to:
  /// **' and '**
  String get and;

  /// No description provided for @termsConditions.
  ///
  /// In en, this message translates to:
  /// **'Terms & Conditions'**
  String get termsConditions;

  /// No description provided for @privacyPolicy.
  ///
  /// In en, this message translates to:
  /// **'Privacy Policy'**
  String get privacyPolicy;

  /// No description provided for @agreeSuffix.
  ///
  /// In en, this message translates to:
  /// **''**
  String get agreeSuffix;

  /// No description provided for @errReachLazyBus.
  ///
  /// In en, this message translates to:
  /// **'Could not reach LazyBus. Check your internet and try again.'**
  String get errReachLazyBus;

  /// No description provided for @newOtpSent.
  ///
  /// In en, this message translates to:
  /// **'A new OTP has been sent to {target}'**
  String newOtpSent(String target);

  /// No description provided for @enterOtpMobile.
  ///
  /// In en, this message translates to:
  /// **'Enter the 6-digit OTP sent to your mobile.'**
  String get enterOtpMobile;

  /// No description provided for @enterOtpEmail.
  ///
  /// In en, this message translates to:
  /// **'Enter the 6-digit OTP sent to your email.'**
  String get enterOtpEmail;

  /// No description provided for @otpVerification.
  ///
  /// In en, this message translates to:
  /// **'OTP Verification'**
  String get otpVerification;

  /// No description provided for @otpSentTo.
  ///
  /// In en, this message translates to:
  /// **'We\'ve sent a 6-digit OTP to'**
  String get otpSentTo;

  /// No description provided for @didntReceiveOtp.
  ///
  /// In en, this message translates to:
  /// **'Didn\'t receive the OTP?  '**
  String get didntReceiveOtp;

  /// No description provided for @resendOtpIn.
  ///
  /// In en, this message translates to:
  /// **'Resend OTP ({seconds}s)'**
  String resendOtpIn(String seconds);

  /// No description provided for @resendOtp.
  ///
  /// In en, this message translates to:
  /// **'Resend OTP'**
  String get resendOtp;

  /// No description provided for @pleaseWait.
  ///
  /// In en, this message translates to:
  /// **'Please wait…'**
  String get pleaseWait;

  /// No description provided for @verifyContinue.
  ///
  /// In en, this message translates to:
  /// **'Verify & Continue'**
  String get verifyContinue;

  /// No description provided for @backToLogin.
  ///
  /// In en, this message translates to:
  /// **'Back to Login'**
  String get backToLogin;

  /// No description provided for @helloName.
  ///
  /// In en, this message translates to:
  /// **'Hello, {name} 👋'**
  String helloName(String name);

  /// No description provided for @homeSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Book bus tickets and travel across India'**
  String get homeSubtitle;

  /// No description provided for @bookBusTickets.
  ///
  /// In en, this message translates to:
  /// **'Book Bus Tickets'**
  String get bookBusTickets;

  /// No description provided for @from.
  ///
  /// In en, this message translates to:
  /// **'From'**
  String get from;

  /// No description provided for @to.
  ///
  /// In en, this message translates to:
  /// **'To'**
  String get to;

  /// No description provided for @journeyDate.
  ///
  /// In en, this message translates to:
  /// **'Journey Date'**
  String get journeyDate;

  /// No description provided for @searchBuses.
  ///
  /// In en, this message translates to:
  /// **'Search Buses'**
  String get searchBuses;

  /// No description provided for @helpSupport.
  ///
  /// In en, this message translates to:
  /// **'Help & Support'**
  String get helpSupport;

  /// No description provided for @referEarn.
  ///
  /// In en, this message translates to:
  /// **'Refer & Earn'**
  String get referEarn;

  /// No description provided for @flatPrefix.
  ///
  /// In en, this message translates to:
  /// **'Flat '**
  String get flatPrefix;

  /// No description provided for @useCode.
  ///
  /// In en, this message translates to:
  /// **'Use Code: '**
  String get useCode;

  /// No description provided for @popularRoutes.
  ///
  /// In en, this message translates to:
  /// **'Popular Routes'**
  String get popularRoutes;

  /// No description provided for @viewAll.
  ///
  /// In en, this message translates to:
  /// **'View All'**
  String get viewAll;

  /// No description provided for @fareOnwards.
  ///
  /// In en, this message translates to:
  /// **'{fare} onwards'**
  String fareOnwards(String fare);

  /// No description provided for @trendingOffers.
  ///
  /// In en, this message translates to:
  /// **'Trending Offers'**
  String get trendingOffers;

  /// No description provided for @newUserOffer.
  ///
  /// In en, this message translates to:
  /// **'New User Offer'**
  String get newUserOffer;

  /// No description provided for @newUserOfferDesc.
  ///
  /// In en, this message translates to:
  /// **'Get up to ₹200 OFF on your first booking'**
  String get newUserOfferDesc;

  /// No description provided for @filterAll.
  ///
  /// In en, this message translates to:
  /// **'All Filters'**
  String get filterAll;

  /// No description provided for @filterSortBy.
  ///
  /// In en, this message translates to:
  /// **'Sort By'**
  String get filterSortBy;

  /// No description provided for @filterBusType.
  ///
  /// In en, this message translates to:
  /// **'Bus Type'**
  String get filterBusType;

  /// No description provided for @filterSeatType.
  ///
  /// In en, this message translates to:
  /// **'Seat Type'**
  String get filterSeatType;

  /// No description provided for @amenities.
  ///
  /// In en, this message translates to:
  /// **'Amenities'**
  String get amenities;

  /// No description provided for @filterPriceRange.
  ///
  /// In en, this message translates to:
  /// **'Price Range'**
  String get filterPriceRange;

  /// No description provided for @filterPriceRangePerSeat.
  ///
  /// In en, this message translates to:
  /// **'Price Range (Per Seat)'**
  String get filterPriceRangePerSeat;

  /// No description provided for @filterRatings.
  ///
  /// In en, this message translates to:
  /// **'Ratings'**
  String get filterRatings;

  /// No description provided for @filterDepartureTime.
  ///
  /// In en, this message translates to:
  /// **'Departure Time'**
  String get filterDepartureTime;

  /// No description provided for @filterBusSeatType.
  ///
  /// In en, this message translates to:
  /// **'Bus & Seat Type'**
  String get filterBusSeatType;

  /// No description provided for @sortPriceLowHigh.
  ///
  /// In en, this message translates to:
  /// **'Price: Low to High'**
  String get sortPriceLowHigh;

  /// No description provided for @sortPriceHighLow.
  ///
  /// In en, this message translates to:
  /// **'Price: High to Low'**
  String get sortPriceHighLow;

  /// No description provided for @sortDepartureEarly.
  ///
  /// In en, this message translates to:
  /// **'Departure: Early'**
  String get sortDepartureEarly;

  /// No description provided for @sortRatingsHighLow.
  ///
  /// In en, this message translates to:
  /// **'Ratings: High to Low'**
  String get sortRatingsHighLow;

  /// No description provided for @busAc.
  ///
  /// In en, this message translates to:
  /// **'AC'**
  String get busAc;

  /// No description provided for @busNonAc.
  ///
  /// In en, this message translates to:
  /// **'Non-AC'**
  String get busNonAc;

  /// No description provided for @busSleeper.
  ///
  /// In en, this message translates to:
  /// **'Sleeper'**
  String get busSleeper;

  /// No description provided for @busSeater.
  ///
  /// In en, this message translates to:
  /// **'Seater'**
  String get busSeater;

  /// No description provided for @amenityWifi.
  ///
  /// In en, this message translates to:
  /// **'Wi-Fi'**
  String get amenityWifi;

  /// No description provided for @amenityCharging.
  ///
  /// In en, this message translates to:
  /// **'Charging'**
  String get amenityCharging;

  /// No description provided for @amenityTv.
  ///
  /// In en, this message translates to:
  /// **'TV'**
  String get amenityTv;

  /// No description provided for @amenityWaterBottle.
  ///
  /// In en, this message translates to:
  /// **'Water Bottle'**
  String get amenityWaterBottle;

  /// No description provided for @amenityBlanket.
  ///
  /// In en, this message translates to:
  /// **'Blanket'**
  String get amenityBlanket;

  /// No description provided for @slotBefore6am.
  ///
  /// In en, this message translates to:
  /// **'Before 6 AM'**
  String get slotBefore6am;

  /// No description provided for @slot6amTo12pm.
  ///
  /// In en, this message translates to:
  /// **'6 AM - 12 PM'**
  String get slot6amTo12pm;

  /// No description provided for @slot12pmTo6pm.
  ///
  /// In en, this message translates to:
  /// **'12 PM - 6 PM'**
  String get slot12pmTo6pm;

  /// No description provided for @slotAfter6pm.
  ///
  /// In en, this message translates to:
  /// **'After 6 PM'**
  String get slotAfter6pm;

  /// No description provided for @filtersSort.
  ///
  /// In en, this message translates to:
  /// **'Filters & Sort'**
  String get filtersSort;

  /// No description provided for @filtersSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Refine your search to find the best bus'**
  String get filtersSubtitle;

  /// No description provided for @clearAll.
  ///
  /// In en, this message translates to:
  /// **'Clear All'**
  String get clearAll;

  /// No description provided for @applyFilters.
  ///
  /// In en, this message translates to:
  /// **'Apply Filters'**
  String get applyFilters;

  /// No description provided for @errLoadBuses.
  ///
  /// In en, this message translates to:
  /// **'Could not load buses. Please try again.'**
  String get errLoadBuses;

  /// No description provided for @availableBuses.
  ///
  /// In en, this message translates to:
  /// **'Available Buses'**
  String get availableBuses;

  /// No description provided for @passengersCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 Passenger} other{{count} Passengers}}'**
  String passengersCount(int count);

  /// No description provided for @sortChip.
  ///
  /// In en, this message translates to:
  /// **'Sort ↑↓'**
  String get sortChip;

  /// No description provided for @filters.
  ///
  /// In en, this message translates to:
  /// **'Filters'**
  String get filters;

  /// No description provided for @searchingBuses.
  ///
  /// In en, this message translates to:
  /// **'Searching buses…'**
  String get searchingBuses;

  /// No description provided for @searchFailed.
  ///
  /// In en, this message translates to:
  /// **'Search failed'**
  String get searchFailed;

  /// No description provided for @busesFound.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 Bus Found} other{{count} Buses Found}}'**
  String busesFound(int count);

  /// No description provided for @tryAgainCaps.
  ///
  /// In en, this message translates to:
  /// **'Try Again'**
  String get tryAgainCaps;

  /// No description provided for @noBusesOn.
  ///
  /// In en, this message translates to:
  /// **'No buses from {from} to {to} on {date}'**
  String noBusesOn(String from, String to, String date);

  /// No description provided for @changeDate.
  ///
  /// In en, this message translates to:
  /// **'Change Date'**
  String get changeDate;

  /// No description provided for @tryAnotherDate.
  ///
  /// In en, this message translates to:
  /// **'Try another date or route.'**
  String get tryAnotherDate;

  /// No description provided for @noBusesMatch.
  ///
  /// In en, this message translates to:
  /// **'No buses match these filters'**
  String get noBusesMatch;

  /// No description provided for @clearFilters.
  ///
  /// In en, this message translates to:
  /// **'Clear Filters'**
  String get clearFilters;

  /// No description provided for @popular.
  ///
  /// In en, this message translates to:
  /// **'Popular'**
  String get popular;

  /// No description provided for @perSeat.
  ///
  /// In en, this message translates to:
  /// **'per seat'**
  String get perSeat;

  /// No description provided for @sleeperFare.
  ///
  /// In en, this message translates to:
  /// **'Sleeper {price}'**
  String sleeperFare(String price);

  /// No description provided for @seatsAvailable.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 Seat Available} other{{count} Seats Available}}'**
  String seatsAvailable(int count);

  /// No description provided for @fillingFast.
  ///
  /// In en, this message translates to:
  /// **'🔥 Filling Fast'**
  String get fillingFast;

  /// No description provided for @selectSeats.
  ///
  /// In en, this message translates to:
  /// **'Select Seats'**
  String get selectSeats;

  /// No description provided for @errLoadBusDetails.
  ///
  /// In en, this message translates to:
  /// **'Could not load bus details.'**
  String get errLoadBusDetails;

  /// No description provided for @busDetails.
  ///
  /// In en, this message translates to:
  /// **'Bus Details'**
  String get busDetails;

  /// No description provided for @selectSeat.
  ///
  /// In en, this message translates to:
  /// **'Select Seat'**
  String get selectSeat;

  /// No description provided for @popularCrown.
  ///
  /// In en, this message translates to:
  /// **'👑 Popular'**
  String get popularCrown;

  /// No description provided for @retry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get retry;

  /// No description provided for @exteriorView.
  ///
  /// In en, this message translates to:
  /// **'Exterior View'**
  String get exteriorView;

  /// No description provided for @lowerBerth.
  ///
  /// In en, this message translates to:
  /// **'Lower Berth'**
  String get lowerBerth;

  /// No description provided for @morePhotos.
  ///
  /// In en, this message translates to:
  /// **'+6 Photos'**
  String get morePhotos;

  /// No description provided for @boardingDroppingPoints.
  ///
  /// In en, this message translates to:
  /// **'Boarding & Dropping Points'**
  String get boardingDroppingPoints;

  /// No description provided for @boardingAt.
  ///
  /// In en, this message translates to:
  /// **'Boarding: {name}'**
  String boardingAt(String name);

  /// No description provided for @droppingAt.
  ///
  /// In en, this message translates to:
  /// **'Dropping: {name}'**
  String droppingAt(String name);

  /// No description provided for @pointsTapToChange.
  ///
  /// In en, this message translates to:
  /// **'{boarding} boarding · {dropping} dropping points — tap to change'**
  String pointsTapToChange(String boarding, String dropping);

  /// No description provided for @cancellationPolicyLine.
  ///
  /// In en, this message translates to:
  /// **'Cancellation allowed up to {hours} hours before departure · Max {seats} seats per booking'**
  String cancellationPolicyLine(String hours, String seats);

  /// No description provided for @ratingsReviews.
  ///
  /// In en, this message translates to:
  /// **'Ratings & Reviews'**
  String get ratingsReviews;

  /// No description provided for @noReviewsYet.
  ///
  /// In en, this message translates to:
  /// **'No reviews yet. Travellers can rate this bus after their trip.'**
  String get noReviewsYet;

  /// No description provided for @reviewsCountN.
  ///
  /// In en, this message translates to:
  /// **'({count, plural, =1{1 Review} other{{count} Reviews}})'**
  String reviewsCountN(int count);

  /// No description provided for @searchSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Find the best buses for your journey'**
  String get searchSubtitle;

  /// No description provided for @passengers.
  ///
  /// In en, this message translates to:
  /// **'Passengers'**
  String get passengers;

  /// No description provided for @quickOptions.
  ///
  /// In en, this message translates to:
  /// **'Quick Options'**
  String get quickOptions;

  /// No description provided for @today.
  ///
  /// In en, this message translates to:
  /// **'Today'**
  String get today;

  /// No description provided for @tomorrow.
  ///
  /// In en, this message translates to:
  /// **'Tomorrow'**
  String get tomorrow;

  /// No description provided for @thisWeekend.
  ///
  /// In en, this message translates to:
  /// **'This Weekend'**
  String get thisWeekend;

  /// No description provided for @fromToDifferent.
  ///
  /// In en, this message translates to:
  /// **'From and To cities must be different.'**
  String get fromToDifferent;

  /// No description provided for @trustSafe.
  ///
  /// In en, this message translates to:
  /// **'Safe & Secure\nBooking'**
  String get trustSafe;

  /// No description provided for @trustWideRange.
  ///
  /// In en, this message translates to:
  /// **'Wide Range\nof Buses'**
  String get trustWideRange;

  /// No description provided for @trustBestPrices.
  ///
  /// In en, this message translates to:
  /// **'Best Prices\n& Offers'**
  String get trustBestPrices;

  /// No description provided for @pickBusFirst.
  ///
  /// In en, this message translates to:
  /// **'Please search and pick a bus first.'**
  String get pickBusFirst;

  /// No description provided for @maxSeatsSelected.
  ///
  /// In en, this message translates to:
  /// **'Maximum {max} seats can be selected'**
  String maxSeatsSelected(String max);

  /// No description provided for @selectAtLeastOneSeat.
  ///
  /// In en, this message translates to:
  /// **'Please select at least 1 seat'**
  String get selectAtLeastOneSeat;

  /// No description provided for @loginToBookSeats.
  ///
  /// In en, this message translates to:
  /// **'Please login to book seats'**
  String get loginToBookSeats;

  /// No description provided for @totalFareSeats.
  ///
  /// In en, this message translates to:
  /// **'Total Fare ({count, plural, =1{1 Seat} other{{count} Seats}})'**
  String totalFareSeats(int count);

  /// No description provided for @noSeatsSelected.
  ///
  /// In en, this message translates to:
  /// **'No seats selected'**
  String get noSeatsSelected;

  /// No description provided for @seatsList.
  ///
  /// In en, this message translates to:
  /// **'Seats: {seats}'**
  String seatsList(String seats);

  /// No description provided for @holding.
  ///
  /// In en, this message translates to:
  /// **'Holding...'**
  String get holding;

  /// No description provided for @continueBtn.
  ///
  /// In en, this message translates to:
  /// **'Continue'**
  String get continueBtn;

  /// No description provided for @seatAvailable.
  ///
  /// In en, this message translates to:
  /// **'Available'**
  String get seatAvailable;

  /// No description provided for @seatSelected.
  ///
  /// In en, this message translates to:
  /// **'Selected'**
  String get seatSelected;

  /// No description provided for @seatBooked.
  ///
  /// In en, this message translates to:
  /// **'Booked'**
  String get seatBooked;

  /// No description provided for @seatLadies.
  ///
  /// In en, this message translates to:
  /// **'Ladies'**
  String get seatLadies;

  /// No description provided for @seatSold.
  ///
  /// In en, this message translates to:
  /// **'Sold'**
  String get seatSold;

  /// No description provided for @knowSeatTypes.
  ///
  /// In en, this message translates to:
  /// **'Know your seat types'**
  String get knowSeatTypes;

  /// No description provided for @seatTypeHead.
  ///
  /// In en, this message translates to:
  /// **'Type'**
  String get seatTypeHead;

  /// No description provided for @seatTypeFemaleOnly.
  ///
  /// In en, this message translates to:
  /// **'Available only for female passenger'**
  String get seatTypeFemaleOnly;

  /// No description provided for @seatTypeSoldFemale.
  ///
  /// In en, this message translates to:
  /// **'Booked by female passenger'**
  String get seatTypeSoldFemale;

  /// No description provided for @seatTypeFree.
  ///
  /// In en, this message translates to:
  /// **'Available for all passengers'**
  String get seatTypeFree;

  /// No description provided for @seatTypeSold.
  ///
  /// In en, this message translates to:
  /// **'Booked by male passenger'**
  String get seatTypeSold;

  /// No description provided for @seatTypeSelected.
  ///
  /// In en, this message translates to:
  /// **'Selected by you'**
  String get seatTypeSelected;

  /// No description provided for @seatLayoutUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Seat layout is not available for this bus.'**
  String get seatLayoutUnavailable;

  /// No description provided for @front.
  ///
  /// In en, this message translates to:
  /// **'Front'**
  String get front;

  /// No description provided for @errLoadStops.
  ///
  /// In en, this message translates to:
  /// **'Could not load the stops.'**
  String get errLoadStops;

  /// No description provided for @boardingDropping.
  ///
  /// In en, this message translates to:
  /// **'Boarding & Dropping'**
  String get boardingDropping;

  /// No description provided for @boardingDroppingSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Select your preferred boarding and dropping points'**
  String get boardingDroppingSubtitle;

  /// No description provided for @continueToPassengerDetails.
  ///
  /// In en, this message translates to:
  /// **'Continue to Passenger Details'**
  String get continueToPassengerDetails;

  /// No description provided for @seats.
  ///
  /// In en, this message translates to:
  /// **'Seats'**
  String get seats;

  /// No description provided for @adultsCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 Adult} other{{count} Adults}}'**
  String adultsCount(int count);

  /// No description provided for @totalFare.
  ///
  /// In en, this message translates to:
  /// **'Total Fare'**
  String get totalFare;

  /// No description provided for @selectBoardingPoint.
  ///
  /// In en, this message translates to:
  /// **'Select Boarding Point'**
  String get selectBoardingPoint;

  /// No description provided for @whereBoard.
  ///
  /// In en, this message translates to:
  /// **'Where will you board the bus?'**
  String get whereBoard;

  /// No description provided for @selectDroppingPoint.
  ///
  /// In en, this message translates to:
  /// **'Select Dropping Point'**
  String get selectDroppingPoint;

  /// No description provided for @whereGetDown.
  ///
  /// In en, this message translates to:
  /// **'Where will you get down from the bus?'**
  String get whereGetDown;

  /// No description provided for @plusNDay.
  ///
  /// In en, this message translates to:
  /// **'+{days} Day'**
  String plusNDay(String days);

  /// No description provided for @errPassengerName.
  ///
  /// In en, this message translates to:
  /// **'Enter the full name of passenger {n}'**
  String errPassengerName(String n);

  /// No description provided for @errPassengerAge.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid age for passenger {n}'**
  String errPassengerAge(String n);

  /// No description provided for @errValidMobile.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid 10-digit mobile number'**
  String get errValidMobile;

  /// No description provided for @errValidEmail.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid email'**
  String get errValidEmail;

  /// No description provided for @savedTravellers.
  ///
  /// In en, this message translates to:
  /// **'Saved Travellers'**
  String get savedTravellers;

  /// No description provided for @nameMe.
  ///
  /// In en, this message translates to:
  /// **'{name} (Me)'**
  String nameMe(String name);

  /// No description provided for @alreadyAdded.
  ///
  /// In en, this message translates to:
  /// **'Already added'**
  String get alreadyAdded;

  /// No description provided for @genderAgeYears.
  ///
  /// In en, this message translates to:
  /// **'{gender} • {age} years'**
  String genderAgeYears(String gender, String age);

  /// No description provided for @passengerDetails.
  ///
  /// In en, this message translates to:
  /// **'Passenger Details'**
  String get passengerDetails;

  /// No description provided for @passengerDetailsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Enter passenger and contact information'**
  String get passengerDetailsSubtitle;

  /// No description provided for @fareDetails.
  ///
  /// In en, this message translates to:
  /// **'Fare Details'**
  String get fareDetails;

  /// No description provided for @continueToPayment.
  ///
  /// In en, this message translates to:
  /// **'Continue to Payment'**
  String get continueToPayment;

  /// No description provided for @boarding.
  ///
  /// In en, this message translates to:
  /// **'Boarding'**
  String get boarding;

  /// No description provided for @dropping.
  ///
  /// In en, this message translates to:
  /// **'Dropping'**
  String get dropping;

  /// No description provided for @passengerDetailsCount.
  ///
  /// In en, this message translates to:
  /// **'Passenger Details ({count})'**
  String passengerDetailsCount(String count);

  /// No description provided for @passengerNSeat.
  ///
  /// In en, this message translates to:
  /// **'Passenger {n} • Seat {seat}'**
  String passengerNSeat(String n, String seat);

  /// No description provided for @passengerN.
  ///
  /// In en, this message translates to:
  /// **'Passenger {n}'**
  String passengerN(String n);

  /// No description provided for @saved.
  ///
  /// In en, this message translates to:
  /// **'Saved'**
  String get saved;

  /// No description provided for @primary.
  ///
  /// In en, this message translates to:
  /// **'Primary'**
  String get primary;

  /// No description provided for @fullNameReq.
  ///
  /// In en, this message translates to:
  /// **'Full Name *'**
  String get fullNameReq;

  /// No description provided for @ageReq.
  ///
  /// In en, this message translates to:
  /// **'Age *'**
  String get ageReq;

  /// No description provided for @genderReq.
  ///
  /// In en, this message translates to:
  /// **'Gender *'**
  String get genderReq;

  /// No description provided for @contactInformation.
  ///
  /// In en, this message translates to:
  /// **'Contact Information'**
  String get contactInformation;

  /// No description provided for @mobileNumberReq.
  ///
  /// In en, this message translates to:
  /// **'Mobile Number *'**
  String get mobileNumberReq;

  /// No description provided for @emailForConfirmation.
  ///
  /// In en, this message translates to:
  /// **'Email (for booking confirmation)'**
  String get emailForConfirmation;

  /// No description provided for @bookingOptions.
  ///
  /// In en, this message translates to:
  /// **'Booking Options'**
  String get bookingOptions;

  /// No description provided for @whatsappDetails.
  ///
  /// In en, this message translates to:
  /// **'Send booking details on WhatsApp'**
  String get whatsappDetails;

  /// No description provided for @gstInvoice.
  ///
  /// In en, this message translates to:
  /// **'I need GST invoice (Business travel)'**
  String get gstInvoice;

  /// No description provided for @savePassengersFuture.
  ///
  /// In en, this message translates to:
  /// **'Save passengers for future bookings'**
  String get savePassengersFuture;

  /// No description provided for @genderMale.
  ///
  /// In en, this message translates to:
  /// **'Male'**
  String get genderMale;

  /// No description provided for @genderFemale.
  ///
  /// In en, this message translates to:
  /// **'Female'**
  String get genderFemale;

  /// No description provided for @genderOther.
  ///
  /// In en, this message translates to:
  /// **'Other'**
  String get genderOther;

  /// No description provided for @selectSeatsFirst.
  ///
  /// In en, this message translates to:
  /// **'Please select your seats first.'**
  String get selectSeatsFirst;

  /// No description provided for @couponApplied.
  ///
  /// In en, this message translates to:
  /// **'{code} applied! You saved {amount}'**
  String couponApplied(String code, String amount);

  /// No description provided for @enterCouponCode.
  ///
  /// In en, this message translates to:
  /// **'Enter a coupon code'**
  String get enterCouponCode;

  /// No description provided for @availableOffers.
  ///
  /// In en, this message translates to:
  /// **'Available Offers'**
  String get availableOffers;

  /// No description provided for @noOffersNow.
  ///
  /// In en, this message translates to:
  /// **'No offers available right now.'**
  String get noOffersNow;

  /// No description provided for @apply.
  ///
  /// In en, this message translates to:
  /// **'Apply'**
  String get apply;

  /// No description provided for @bookingSummary.
  ///
  /// In en, this message translates to:
  /// **'Booking Summary'**
  String get bookingSummary;

  /// No description provided for @bookingSummarySubtitle.
  ///
  /// In en, this message translates to:
  /// **'Review your booking and apply offers'**
  String get bookingSummarySubtitle;

  /// No description provided for @totalAmount.
  ///
  /// In en, this message translates to:
  /// **'Total Amount'**
  String get totalAmount;

  /// No description provided for @fareRules.
  ///
  /// In en, this message translates to:
  /// **'Fare Rules'**
  String get fareRules;

  /// No description provided for @proceedToPayment.
  ///
  /// In en, this message translates to:
  /// **'Proceed to Payment'**
  String get proceedToPayment;

  /// No description provided for @edit.
  ///
  /// In en, this message translates to:
  /// **'Edit'**
  String get edit;

  /// No description provided for @applyCouponOffer.
  ///
  /// In en, this message translates to:
  /// **'Apply Coupon / Offer'**
  String get applyCouponOffer;

  /// No description provided for @enterCouponHint.
  ///
  /// In en, this message translates to:
  /// **'Enter coupon code'**
  String get enterCouponHint;

  /// No description provided for @remove.
  ///
  /// In en, this message translates to:
  /// **'Remove'**
  String get remove;

  /// No description provided for @viewAllOffers.
  ///
  /// In en, this message translates to:
  /// **'View all offers >'**
  String get viewAllOffers;

  /// No description provided for @seatFareCalc.
  ///
  /// In en, this message translates to:
  /// **'Seat Fare ({price} × {count})'**
  String seatFareCalc(String price, String count);

  /// No description provided for @convenienceFee.
  ///
  /// In en, this message translates to:
  /// **'Convenience Fee'**
  String get convenienceFee;

  /// No description provided for @offerDiscountCode.
  ///
  /// In en, this message translates to:
  /// **'Offer Discount ({code})'**
  String offerDiscountCode(String code);

  /// No description provided for @totalPayableAmount.
  ///
  /// In en, this message translates to:
  /// **'Total Payable Amount'**
  String get totalPayableAmount;

  /// No description provided for @freeCancellation.
  ///
  /// In en, this message translates to:
  /// **'Free Cancellation'**
  String get freeCancellation;

  /// No description provided for @cancelUpToRefund.
  ///
  /// In en, this message translates to:
  /// **'Cancel up to {hours} hours before departure and get the fare refunded.'**
  String cancelUpToRefund(String hours);

  /// No description provided for @selectSeatsAddPassengers.
  ///
  /// In en, this message translates to:
  /// **'Please select seats and add passenger details first.'**
  String get selectSeatsAddPassengers;

  /// No description provided for @selectSeatsAgain.
  ///
  /// In en, this message translates to:
  /// **'Select seats again'**
  String get selectSeatsAgain;

  /// No description provided for @ok.
  ///
  /// In en, this message translates to:
  /// **'OK'**
  String get ok;

  /// No description provided for @paymentReceived.
  ///
  /// In en, this message translates to:
  /// **'Payment received'**
  String get paymentReceived;

  /// No description provided for @paymentNotConfirmed.
  ///
  /// In en, this message translates to:
  /// **'We could not confirm your booking yet ({error}). If money was deducted, it will be confirmed or refunded automatically. Check My Bookings or contact support with payment ID {paymentId}.'**
  String paymentNotConfirmed(String error, String paymentId);

  /// No description provided for @paymentCancelledSeats.
  ///
  /// In en, this message translates to:
  /// **'Payment cancelled. Your seats stay reserved for a few minutes – tap Pay to try again.'**
  String get paymentCancelledSeats;

  /// No description provided for @paymentFailedMsg.
  ///
  /// In en, this message translates to:
  /// **'Payment failed: {message}'**
  String paymentFailedMsg(String message);

  /// No description provided for @pleaseTryAgain.
  ///
  /// In en, this message translates to:
  /// **'please try again'**
  String get pleaseTryAgain;

  /// No description provided for @payMethodUpiDesc.
  ///
  /// In en, this message translates to:
  /// **'Pay using Google Pay, PhonePe, Paytm, etc.'**
  String get payMethodUpiDesc;

  /// No description provided for @payMethodCard.
  ///
  /// In en, this message translates to:
  /// **'Credit / Debit Card'**
  String get payMethodCard;

  /// No description provided for @payMethodCardDesc.
  ///
  /// In en, this message translates to:
  /// **'Visa, Mastercard, Rupay & more'**
  String get payMethodCardDesc;

  /// No description provided for @payMethodNetBanking.
  ///
  /// In en, this message translates to:
  /// **'Net Banking'**
  String get payMethodNetBanking;

  /// No description provided for @payMethodNetBankingDesc.
  ///
  /// In en, this message translates to:
  /// **'All major banks supported'**
  String get payMethodNetBankingDesc;

  /// No description provided for @payMethodWallets.
  ///
  /// In en, this message translates to:
  /// **'Wallets'**
  String get payMethodWallets;

  /// No description provided for @payMethodWalletsDesc.
  ///
  /// In en, this message translates to:
  /// **'Paytm, Amazon Pay, Mobikwik & more'**
  String get payMethodWalletsDesc;

  /// No description provided for @payment.
  ///
  /// In en, this message translates to:
  /// **'Payment'**
  String get payment;

  /// No description provided for @paymentSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Complete your booking securely'**
  String get paymentSubtitle;

  /// No description provided for @totalPayable.
  ///
  /// In en, this message translates to:
  /// **'Total Payable'**
  String get totalPayable;

  /// No description provided for @securePayment.
  ///
  /// In en, this message translates to:
  /// **'Secure Payment'**
  String get securePayment;

  /// No description provided for @pleaseWaitDots.
  ///
  /// In en, this message translates to:
  /// **'Please wait...'**
  String get pleaseWaitDots;

  /// No description provided for @payAmount.
  ///
  /// In en, this message translates to:
  /// **'Pay {amount}'**
  String payAmount(String amount);

  /// No description provided for @viewDetails.
  ///
  /// In en, this message translates to:
  /// **'View Details >'**
  String get viewDetails;

  /// No description provided for @seatFare.
  ///
  /// In en, this message translates to:
  /// **'Seat Fare'**
  String get seatFare;

  /// No description provided for @discountCode.
  ///
  /// In en, this message translates to:
  /// **'Discount ({code})'**
  String discountCode(String code);

  /// No description provided for @selectPaymentMethod.
  ///
  /// In en, this message translates to:
  /// **'Select Payment Method'**
  String get selectPaymentMethod;

  /// No description provided for @recommended.
  ///
  /// In en, this message translates to:
  /// **'Recommended'**
  String get recommended;

  /// No description provided for @securePayment100.
  ///
  /// In en, this message translates to:
  /// **'100% Secure Payment'**
  String get securePayment100;

  /// No description provided for @paymentProtected.
  ///
  /// In en, this message translates to:
  /// **'Your payment is protected with industry standard encryption.'**
  String get paymentProtected;

  /// No description provided for @goToHome.
  ///
  /// In en, this message translates to:
  /// **'Go to Home'**
  String get goToHome;

  /// No description provided for @bookingConfirmedExcl.
  ///
  /// In en, this message translates to:
  /// **'Booking Confirmed!'**
  String get bookingConfirmedExcl;

  /// No description provided for @ticketBookedSuccess.
  ///
  /// In en, this message translates to:
  /// **'Your bus ticket has been booked successfully.'**
  String get ticketBookedSuccess;

  /// No description provided for @bookingIdValue.
  ///
  /// In en, this message translates to:
  /// **'Booking ID: {id}'**
  String bookingIdValue(String id);

  /// No description provided for @duration.
  ///
  /// In en, this message translates to:
  /// **'Duration'**
  String get duration;

  /// No description provided for @totalPaid.
  ///
  /// In en, this message translates to:
  /// **'Total Paid'**
  String get totalPaid;

  /// No description provided for @eTicketGenerated.
  ///
  /// In en, this message translates to:
  /// **'E-Ticket Generated'**
  String get eTicketGenerated;

  /// No description provided for @tapViewETicket.
  ///
  /// In en, this message translates to:
  /// **'Tap here to view your E-Ticket & QR pass'**
  String get tapViewETicket;

  /// No description provided for @downloadTicketPdf.
  ///
  /// In en, this message translates to:
  /// **'Download Ticket (PDF)'**
  String get downloadTicketPdf;

  /// No description provided for @shareOnWhatsApp.
  ///
  /// In en, this message translates to:
  /// **'Share on WhatsApp'**
  String get shareOnWhatsApp;

  /// No description provided for @tripDetails.
  ///
  /// In en, this message translates to:
  /// **'Trip Details'**
  String get tripDetails;

  /// No description provided for @boardingPoint.
  ///
  /// In en, this message translates to:
  /// **'Boarding Point'**
  String get boardingPoint;

  /// No description provided for @droppingPoint.
  ///
  /// In en, this message translates to:
  /// **'Dropping Point'**
  String get droppingPoint;

  /// No description provided for @whatsNext.
  ///
  /// In en, this message translates to:
  /// **'What\'s Next?'**
  String get whatsNext;

  /// No description provided for @getTravelUpdates.
  ///
  /// In en, this message translates to:
  /// **'Get Travel Updates'**
  String get getTravelUpdates;

  /// No description provided for @realTimeAlerts.
  ///
  /// In en, this message translates to:
  /// **'Real-time alerts on trip'**
  String get realTimeAlerts;

  /// No description provided for @viewETicket.
  ///
  /// In en, this message translates to:
  /// **'View E-Ticket'**
  String get viewETicket;

  /// No description provided for @qrPassRules.
  ///
  /// In en, this message translates to:
  /// **'QR pass & rules'**
  String get qrPassRules;

  /// No description provided for @eTicket.
  ///
  /// In en, this message translates to:
  /// **'E-Ticket'**
  String get eTicket;

  /// No description provided for @bookingConfirmedTick.
  ///
  /// In en, this message translates to:
  /// **'✓ Booking Confirmed'**
  String get bookingConfirmedTick;

  /// No description provided for @share.
  ///
  /// In en, this message translates to:
  /// **'Share'**
  String get share;

  /// No description provided for @downloadPdf.
  ///
  /// In en, this message translates to:
  /// **'Download\nPDF'**
  String get downloadPdf;

  /// No description provided for @addToCalendar.
  ///
  /// In en, this message translates to:
  /// **'Add to\nCalendar'**
  String get addToCalendar;

  /// No description provided for @goToMyBookings.
  ///
  /// In en, this message translates to:
  /// **'Go to My Bookings'**
  String get goToMyBookings;

  /// No description provided for @bookingIdPnr.
  ///
  /// In en, this message translates to:
  /// **'Booking ID (PNR)'**
  String get bookingIdPnr;

  /// No description provided for @scanForCheckIn.
  ///
  /// In en, this message translates to:
  /// **'Scan for Check-in'**
  String get scanForCheckIn;

  /// No description provided for @paymentSuccessful.
  ///
  /// In en, this message translates to:
  /// **'Payment Successful'**
  String get paymentSuccessful;

  /// No description provided for @bookingValidForTravel.
  ///
  /// In en, this message translates to:
  /// **'Your booking is confirmed and ticket is valid for travel.'**
  String get bookingValidForTravel;

  /// No description provided for @importantInstructions.
  ///
  /// In en, this message translates to:
  /// **'Important Instructions'**
  String get importantInstructions;

  /// No description provided for @instrCarryId.
  ///
  /// In en, this message translates to:
  /// **'Carry a valid Govt. ID (Aadhaar, PAN, DL, etc.) during travel.'**
  String get instrCarryId;

  /// No description provided for @instrReachEarly.
  ///
  /// In en, this message translates to:
  /// **'Reach the boarding point at least 15–20 minutes before departure.'**
  String get instrReachEarly;

  /// No description provided for @instrShowTicket.
  ///
  /// In en, this message translates to:
  /// **'Show this e-ticket (printed or on mobile) to the bus staff during boarding.'**
  String get instrShowTicket;

  /// No description provided for @instrCancellation.
  ///
  /// In en, this message translates to:
  /// **'Cancellation is allowed up to 4 hours before departure.'**
  String get instrCancellation;

  /// No description provided for @all.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get all;

  /// No description provided for @noBookingsInTab.
  ///
  /// In en, this message translates to:
  /// **'No {tab} bookings.'**
  String noBookingsInTab(String tab);

  /// No description provided for @myBookingsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Manage your bus tickets, cancel or download'**
  String get myBookingsSubtitle;

  /// No description provided for @viewFullHistory.
  ///
  /// In en, this message translates to:
  /// **'View Full Booking History'**
  String get viewFullHistory;

  /// No description provided for @noBookingsYetLong.
  ///
  /// In en, this message translates to:
  /// **'No bookings yet. Your tickets will show here after you book a bus.'**
  String get noBookingsYetLong;

  /// No description provided for @loadMore.
  ///
  /// In en, this message translates to:
  /// **'Load more'**
  String get loadMore;

  /// No description provided for @refunded.
  ///
  /// In en, this message translates to:
  /// **'Refunded'**
  String get refunded;

  /// No description provided for @viewTicket.
  ///
  /// In en, this message translates to:
  /// **'View Ticket'**
  String get viewTicket;

  /// No description provided for @cancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get cancel;

  /// No description provided for @cancellationWindowClosed.
  ///
  /// In en, this message translates to:
  /// **'Cancellation window has closed for this trip. Please contact support.'**
  String get cancellationWindowClosed;

  /// No description provided for @downloadPdf1.
  ///
  /// In en, this message translates to:
  /// **'Download PDF'**
  String get downloadPdf1;

  /// No description provided for @bookingHistory.
  ///
  /// In en, this message translates to:
  /// **'Booking History'**
  String get bookingHistory;

  /// No description provided for @bookingHistorySubtitle.
  ///
  /// In en, this message translates to:
  /// **'Your complete travel and booking records'**
  String get bookingHistorySubtitle;

  /// No description provided for @searchHistoryHint.
  ///
  /// In en, this message translates to:
  /// **'Search by Booking ID, Route or Operator'**
  String get searchHistoryHint;

  /// No description provided for @filter.
  ///
  /// In en, this message translates to:
  /// **'Filter'**
  String get filter;

  /// No description provided for @totalBookings.
  ///
  /// In en, this message translates to:
  /// **'Total Bookings'**
  String get totalBookings;

  /// No description provided for @allBookingHistory.
  ///
  /// In en, this message translates to:
  /// **'All Booking History'**
  String get allBookingHistory;

  /// No description provided for @newestFirst.
  ///
  /// In en, this message translates to:
  /// **'↑↓ Newest First v'**
  String get newestFirst;

  /// No description provided for @oldestFirst.
  ///
  /// In en, this message translates to:
  /// **'↑↓ Oldest First v'**
  String get oldestFirst;

  /// No description provided for @noBookingsYet.
  ///
  /// In en, this message translates to:
  /// **'No bookings yet.'**
  String get noBookingsYet;

  /// No description provided for @noBookingsMatch.
  ///
  /// In en, this message translates to:
  /// **'No bookings match your search.'**
  String get noBookingsMatch;

  /// No description provided for @seatsInline.
  ///
  /// In en, this message translates to:
  /// **'Seats: {seats}   '**
  String seatsInline(String seats);

  /// No description provided for @passengersInline.
  ///
  /// In en, this message translates to:
  /// **'Passengers: {count}   '**
  String passengersInline(String count);

  /// No description provided for @historyFooter.
  ///
  /// In en, this message translates to:
  /// **'Booking history shows your past, upcoming and cancelled bookings with payment and refund details.'**
  String get historyFooter;

  /// No description provided for @cannotCancelOnline.
  ///
  /// In en, this message translates to:
  /// **'This booking can no longer be cancelled online. Please contact support.'**
  String get cannotCancelOnline;

  /// No description provided for @cancelBookingQ.
  ///
  /// In en, this message translates to:
  /// **'Cancel Booking?'**
  String get cancelBookingQ;

  /// No description provided for @pnrSeatsLine.
  ///
  /// In en, this message translates to:
  /// **'PNR {pnr} • Seats {seats}'**
  String pnrSeatsLine(String pnr, String seats);

  /// No description provided for @refundAmount.
  ///
  /// In en, this message translates to:
  /// **'Refund amount'**
  String get refundAmount;

  /// No description provided for @refundNote.
  ///
  /// In en, this message translates to:
  /// **'Convenience fee is not refunded. The refund goes to your original payment method in 5–7 working days.'**
  String get refundNote;

  /// No description provided for @reasonOptional.
  ///
  /// In en, this message translates to:
  /// **'Reason (optional)'**
  String get reasonOptional;

  /// No description provided for @keepBooking.
  ///
  /// In en, this message translates to:
  /// **'Keep Booking'**
  String get keepBooking;

  /// No description provided for @cancelBooking.
  ///
  /// In en, this message translates to:
  /// **'Cancel Booking'**
  String get cancelBooking;

  /// No description provided for @bookingCancelledRefund.
  ///
  /// In en, this message translates to:
  /// **'Booking cancelled. {amount} will be refunded in 5–7 working days.'**
  String bookingCancelledRefund(String amount);

  /// No description provided for @bookingCancelled.
  ///
  /// In en, this message translates to:
  /// **'Booking cancelled.'**
  String get bookingCancelled;

  /// No description provided for @errTicketPdf.
  ///
  /// In en, this message translates to:
  /// **'Could not create the ticket PDF. Please try again.'**
  String get errTicketPdf;

  /// No description provided for @errShareMenu.
  ///
  /// In en, this message translates to:
  /// **'Could not open the share menu.'**
  String get errShareMenu;

  /// No description provided for @tripTimeUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Trip time is not available for this ticket.'**
  String get tripTimeUnavailable;

  /// No description provided for @noCalendarApp.
  ///
  /// In en, this message translates to:
  /// **'No calendar app found on this phone.'**
  String get noCalendarApp;

  /// No description provided for @profileUpdated.
  ///
  /// In en, this message translates to:
  /// **'Profile updated'**
  String get profileUpdated;

  /// No description provided for @takePhoto.
  ///
  /// In en, this message translates to:
  /// **'Take Photo'**
  String get takePhoto;

  /// No description provided for @chooseFromGallery.
  ///
  /// In en, this message translates to:
  /// **'Choose from Gallery'**
  String get chooseFromGallery;

  /// No description provided for @removePhoto.
  ///
  /// In en, this message translates to:
  /// **'Remove Photo'**
  String get removePhoto;

  /// No description provided for @photoRemoved.
  ///
  /// In en, this message translates to:
  /// **'Profile photo removed'**
  String get photoRemoved;

  /// No description provided for @photoUpdated.
  ///
  /// In en, this message translates to:
  /// **'Profile photo updated'**
  String get photoUpdated;

  /// No description provided for @myProfile.
  ///
  /// In en, this message translates to:
  /// **'My Profile'**
  String get myProfile;

  /// No description provided for @myProfileSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Manage your account, bookings and preferences'**
  String get myProfileSubtitle;

  /// No description provided for @mobileNotAdded.
  ///
  /// In en, this message translates to:
  /// **'Mobile number not added'**
  String get mobileNotAdded;

  /// No description provided for @editProfile.
  ///
  /// In en, this message translates to:
  /// **'Edit Profile'**
  String get editProfile;

  /// No description provided for @personalInformation.
  ///
  /// In en, this message translates to:
  /// **'Personal Information'**
  String get personalInformation;

  /// No description provided for @personalInfoProfileSub.
  ///
  /// In en, this message translates to:
  /// **'Update your name, mobile, email and more'**
  String get personalInfoProfileSub;

  /// No description provided for @savedPassengers.
  ///
  /// In en, this message translates to:
  /// **'Saved Passengers'**
  String get savedPassengers;

  /// No description provided for @savedTravellersCount.
  ///
  /// In en, this message translates to:
  /// **'{count} saved travellers'**
  String savedTravellersCount(String count);

  /// No description provided for @manageFrequentTravellers.
  ///
  /// In en, this message translates to:
  /// **'Manage frequent travellers'**
  String get manageFrequentTravellers;

  /// No description provided for @savedAddresses.
  ///
  /// In en, this message translates to:
  /// **'Saved Addresses'**
  String get savedAddresses;

  /// No description provided for @savedAddressesCount.
  ///
  /// In en, this message translates to:
  /// **'{count} saved addresses'**
  String savedAddressesCount(String count);

  /// No description provided for @manageLocations.
  ///
  /// In en, this message translates to:
  /// **'Manage your boarding & dropping locations'**
  String get manageLocations;

  /// No description provided for @paymentMethods.
  ///
  /// In en, this message translates to:
  /// **'Payment Methods'**
  String get paymentMethods;

  /// No description provided for @paymentMethodsSub.
  ///
  /// In en, this message translates to:
  /// **'UPI, Cards, Net Banking and Wallets'**
  String get paymentMethodsSub;

  /// No description provided for @appSettings.
  ///
  /// In en, this message translates to:
  /// **'App Settings'**
  String get appSettings;

  /// No description provided for @appSettingsSub.
  ///
  /// In en, this message translates to:
  /// **'Notifications, language, theme and more'**
  String get appSettingsSub;

  /// No description provided for @helpSupportSub.
  ///
  /// In en, this message translates to:
  /// **'Get help, raise a request or chat with us'**
  String get helpSupportSub;

  /// No description provided for @termsPolicies.
  ///
  /// In en, this message translates to:
  /// **'Terms & Policies'**
  String get termsPolicies;

  /// No description provided for @termsPoliciesSub.
  ///
  /// In en, this message translates to:
  /// **'Privacy Policy, Terms of Use, Cancellation Policy'**
  String get termsPoliciesSub;

  /// No description provided for @logout.
  ///
  /// In en, this message translates to:
  /// **'Logout'**
  String get logout;

  /// No description provided for @logoutSub.
  ///
  /// In en, this message translates to:
  /// **'Sign out from your account'**
  String get logoutSub;

  /// No description provided for @addressLimit.
  ///
  /// In en, this message translates to:
  /// **'You can save up to {limit} addresses.'**
  String addressLimit(String limit);

  /// No description provided for @addressSaved.
  ///
  /// In en, this message translates to:
  /// **'Address saved'**
  String get addressSaved;

  /// No description provided for @addressUpdated.
  ///
  /// In en, this message translates to:
  /// **'Address updated'**
  String get addressUpdated;

  /// No description provided for @defaultAddressSet.
  ///
  /// In en, this message translates to:
  /// **'{title} is now your default address'**
  String defaultAddressSet(String title);

  /// No description provided for @removeAddressQ.
  ///
  /// In en, this message translates to:
  /// **'Remove address?'**
  String get removeAddressQ;

  /// No description provided for @removeAddressBody.
  ///
  /// In en, this message translates to:
  /// **'{title} ({line}) will be removed from your saved addresses.'**
  String removeAddressBody(String title, String line);

  /// No description provided for @keep.
  ///
  /// In en, this message translates to:
  /// **'Keep'**
  String get keep;

  /// No description provided for @addressRemoved.
  ///
  /// In en, this message translates to:
  /// **'Address removed'**
  String get addressRemoved;

  /// No description provided for @savedAddressesSub.
  ///
  /// In en, this message translates to:
  /// **'Your usual boarding & dropping locations'**
  String get savedAddressesSub;

  /// No description provided for @addAddress.
  ///
  /// In en, this message translates to:
  /// **'Add Address'**
  String get addAddress;

  /// No description provided for @noSavedAddresses.
  ///
  /// In en, this message translates to:
  /// **'No saved addresses yet. Add your home, office or hostel to find nearby boarding points faster.'**
  String get noSavedAddresses;

  /// No description provided for @defaultBadge.
  ///
  /// In en, this message translates to:
  /// **'Default'**
  String get defaultBadge;

  /// No description provided for @setAsDefault.
  ///
  /// In en, this message translates to:
  /// **'Set as default'**
  String get setAsDefault;

  /// No description provided for @errAddressName.
  ///
  /// In en, this message translates to:
  /// **'Give this address a name, e.g. Hostel'**
  String get errAddressName;

  /// No description provided for @errAddressLine.
  ///
  /// In en, this message translates to:
  /// **'Enter the address (house / street / area)'**
  String get errAddressLine;

  /// No description provided for @errCity.
  ///
  /// In en, this message translates to:
  /// **'Enter the city'**
  String get errCity;

  /// No description provided for @errPinCode.
  ///
  /// In en, this message translates to:
  /// **'PIN code must be 6 digits'**
  String get errPinCode;

  /// No description provided for @editAddress.
  ///
  /// In en, this message translates to:
  /// **'Edit Address'**
  String get editAddress;

  /// No description provided for @addressNameField.
  ///
  /// In en, this message translates to:
  /// **'Address name *  (e.g. Hostel)'**
  String get addressNameField;

  /// No description provided for @addressLineField.
  ///
  /// In en, this message translates to:
  /// **'House / Street / Area *'**
  String get addressLineField;

  /// No description provided for @landmark.
  ///
  /// In en, this message translates to:
  /// **'Landmark'**
  String get landmark;

  /// No description provided for @cityReq.
  ///
  /// In en, this message translates to:
  /// **'City *'**
  String get cityReq;

  /// No description provided for @pinCode.
  ///
  /// In en, this message translates to:
  /// **'PIN code'**
  String get pinCode;

  /// No description provided for @state.
  ///
  /// In en, this message translates to:
  /// **'State'**
  String get state;

  /// No description provided for @makeDefaultAddress.
  ///
  /// In en, this message translates to:
  /// **'Make this my default address'**
  String get makeDefaultAddress;

  /// No description provided for @saving.
  ///
  /// In en, this message translates to:
  /// **'Saving...'**
  String get saving;

  /// No description provided for @saveAddress.
  ///
  /// In en, this message translates to:
  /// **'Save Address'**
  String get saveAddress;

  /// No description provided for @passengerLimit.
  ///
  /// In en, this message translates to:
  /// **'You can save up to {limit} passengers.'**
  String passengerLimit(String limit);

  /// No description provided for @passengerSaved.
  ///
  /// In en, this message translates to:
  /// **'Passenger saved'**
  String get passengerSaved;

  /// No description provided for @passengerUpdated.
  ///
  /// In en, this message translates to:
  /// **'Passenger updated'**
  String get passengerUpdated;

  /// No description provided for @removePassengerQ.
  ///
  /// In en, this message translates to:
  /// **'Remove passenger?'**
  String get removePassengerQ;

  /// No description provided for @removePassengerBody.
  ///
  /// In en, this message translates to:
  /// **'{name} will be removed from your saved passengers.'**
  String removePassengerBody(String name);

  /// No description provided for @passengerRemoved.
  ///
  /// In en, this message translates to:
  /// **'Passenger removed'**
  String get passengerRemoved;

  /// No description provided for @savedPassengersSub.
  ///
  /// In en, this message translates to:
  /// **'Manage frequent travellers for faster booking'**
  String get savedPassengersSub;

  /// No description provided for @addPassenger.
  ///
  /// In en, this message translates to:
  /// **'Add Passenger'**
  String get addPassenger;

  /// No description provided for @noSavedPassengers.
  ///
  /// In en, this message translates to:
  /// **'No saved passengers yet. Add family and friends you travel with to fill their details in one tap.'**
  String get noSavedPassengers;

  /// No description provided for @meBadge.
  ///
  /// In en, this message translates to:
  /// **'Me'**
  String get meBadge;

  /// No description provided for @errFullName.
  ///
  /// In en, this message translates to:
  /// **'Enter the full name'**
  String get errFullName;

  /// No description provided for @errValidAge.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid age'**
  String get errValidAge;

  /// No description provided for @editPassenger.
  ///
  /// In en, this message translates to:
  /// **'Edit Passenger'**
  String get editPassenger;

  /// No description provided for @thisIsMe.
  ///
  /// In en, this message translates to:
  /// **'This is me'**
  String get thisIsMe;

  /// No description provided for @savePassenger.
  ///
  /// In en, this message translates to:
  /// **'Save Passenger'**
  String get savePassenger;

  /// No description provided for @enterYourFirstName.
  ///
  /// In en, this message translates to:
  /// **'Enter your first name'**
  String get enterYourFirstName;

  /// No description provided for @firstNameReq.
  ///
  /// In en, this message translates to:
  /// **'First Name *'**
  String get firstNameReq;

  /// No description provided for @mobileForBookings.
  ///
  /// In en, this message translates to:
  /// **'Mobile Number (for bookings)'**
  String get mobileForBookings;

  /// No description provided for @email.
  ///
  /// In en, this message translates to:
  /// **'Email'**
  String get email;

  /// No description provided for @gender.
  ///
  /// In en, this message translates to:
  /// **'Gender'**
  String get gender;

  /// No description provided for @dateOfBirth.
  ///
  /// In en, this message translates to:
  /// **'Date of Birth'**
  String get dateOfBirth;

  /// No description provided for @selectDate.
  ///
  /// In en, this message translates to:
  /// **'Select date'**
  String get selectDate;

  /// No description provided for @saveChanges.
  ///
  /// In en, this message translates to:
  /// **'Save Changes'**
  String get saveChanges;

  /// No description provided for @minBooking.
  ///
  /// In en, this message translates to:
  /// **'Min booking {amount}'**
  String minBooking(String amount);

  /// No description provided for @validTill.
  ///
  /// In en, this message translates to:
  /// **'Valid till {date}'**
  String validTill(String date);

  /// No description provided for @newUsersOnly.
  ///
  /// In en, this message translates to:
  /// **'New users only'**
  String get newUsersOnly;

  /// No description provided for @offersCoupons.
  ///
  /// In en, this message translates to:
  /// **'Offers & Coupons'**
  String get offersCoupons;

  /// No description provided for @offersSub.
  ///
  /// In en, this message translates to:
  /// **'Save more on every bus ticket booking'**
  String get offersSub;

  /// No description provided for @noOffersCheckBack.
  ///
  /// In en, this message translates to:
  /// **'No offers right now. Check back soon for new deals!'**
  String get noOffersCheckBack;

  /// No description provided for @codeValue.
  ///
  /// In en, this message translates to:
  /// **'Code: {code}'**
  String codeValue(String code);

  /// No description provided for @couponCopied.
  ///
  /// In en, this message translates to:
  /// **'Coupon {code} copied!'**
  String couponCopied(String code);

  /// No description provided for @referEarn100.
  ///
  /// In en, this message translates to:
  /// **'Refer & Earn ₹100'**
  String get referEarn100;

  /// No description provided for @inviteFriendsDesc.
  ///
  /// In en, this message translates to:
  /// **'Invite your friends to LazyBus and earn ₹100 on their first booking.'**
  String get inviteFriendsDesc;

  /// No description provided for @inviteFriendsNow.
  ///
  /// In en, this message translates to:
  /// **'Invite Friends Now'**
  String get inviteFriendsNow;

  /// No description provided for @notifTabBookings.
  ///
  /// In en, this message translates to:
  /// **'Bookings'**
  String get notifTabBookings;

  /// No description provided for @notifTabUpdates.
  ///
  /// In en, this message translates to:
  /// **'Updates'**
  String get notifTabUpdates;

  /// No description provided for @yesterday.
  ///
  /// In en, this message translates to:
  /// **'Yesterday'**
  String get yesterday;

  /// No description provided for @earlier.
  ///
  /// In en, this message translates to:
  /// **'Earlier'**
  String get earlier;

  /// No description provided for @notifications.
  ///
  /// In en, this message translates to:
  /// **'Notifications'**
  String get notifications;

  /// No description provided for @notificationsSub.
  ///
  /// In en, this message translates to:
  /// **'Booking updates and promotional offers'**
  String get notificationsSub;

  /// No description provided for @noNotificationsYet.
  ///
  /// In en, this message translates to:
  /// **'No notifications yet. Booking updates and offers will show here.'**
  String get noNotificationsYet;

  /// No description provided for @markAllRead.
  ///
  /// In en, this message translates to:
  /// **'Mark all as read'**
  String get markAllRead;

  /// No description provided for @errLoadReferral.
  ///
  /// In en, this message translates to:
  /// **'Could not load your referral details.'**
  String get errLoadReferral;

  /// No description provided for @inviteCopied.
  ///
  /// In en, this message translates to:
  /// **'Invite message copied! Paste it in WhatsApp, Telegram or any app.'**
  String get inviteCopied;

  /// No description provided for @enterFriendsCode.
  ///
  /// In en, this message translates to:
  /// **'Enter a friend\'s code'**
  String get enterFriendsCode;

  /// No description provided for @enterReferralCode.
  ///
  /// In en, this message translates to:
  /// **'Enter the referral code.'**
  String get enterReferralCode;

  /// No description provided for @codeAppliedReward.
  ///
  /// In en, this message translates to:
  /// **'Code applied! You both get the reward after your first trip.'**
  String get codeAppliedReward;

  /// No description provided for @errApplyCode.
  ///
  /// In en, this message translates to:
  /// **'Could not apply the code.'**
  String get errApplyCode;

  /// No description provided for @applying.
  ///
  /// In en, this message translates to:
  /// **'Applying…'**
  String get applying;

  /// No description provided for @referSub.
  ///
  /// In en, this message translates to:
  /// **'Invite your friends, they book and you both earn rewards!'**
  String get referSub;

  /// No description provided for @inviteEarnRewards.
  ///
  /// In en, this message translates to:
  /// **'Invite Friends &\nEarn Rewards!'**
  String get inviteEarnRewards;

  /// No description provided for @get100PerFriend.
  ///
  /// In en, this message translates to:
  /// **'Get ₹100 for every friend who completes their first bus trip.'**
  String get get100PerFriend;

  /// No description provided for @yourReferralCode.
  ///
  /// In en, this message translates to:
  /// **'Your Referral Code'**
  String get yourReferralCode;

  /// No description provided for @referralCodeCopied.
  ///
  /// In en, this message translates to:
  /// **'Referral code copied!'**
  String get referralCodeCopied;

  /// No description provided for @yourEarnings.
  ///
  /// In en, this message translates to:
  /// **'Your Earnings'**
  String get yourEarnings;

  /// No description provided for @shareLink.
  ///
  /// In en, this message translates to:
  /// **'Link'**
  String get shareLink;

  /// No description provided for @shareContacts.
  ///
  /// In en, this message translates to:
  /// **'Contacts'**
  String get shareContacts;

  /// No description provided for @shareMore.
  ///
  /// In en, this message translates to:
  /// **'More'**
  String get shareMore;

  /// No description provided for @haveReferralCode.
  ///
  /// In en, this message translates to:
  /// **'Have a friend\'s referral code? Enter it'**
  String get haveReferralCode;

  /// No description provided for @joinedWithCode.
  ///
  /// In en, this message translates to:
  /// **'Joined with {name}\'s code'**
  String joinedWithCode(String name);

  /// No description provided for @tapToRetry.
  ///
  /// In en, this message translates to:
  /// **'{error}  Tap to retry.'**
  String tapToRetry(String error);

  /// No description provided for @howItWorks.
  ///
  /// In en, this message translates to:
  /// **'How It Works?'**
  String get howItWorks;

  /// No description provided for @stepInvite.
  ///
  /// In en, this message translates to:
  /// **'1. Invite'**
  String get stepInvite;

  /// No description provided for @stepInviteDesc.
  ///
  /// In en, this message translates to:
  /// **'Share your referral code or link'**
  String get stepInviteDesc;

  /// No description provided for @stepFriendBooks.
  ///
  /// In en, this message translates to:
  /// **'2. Friend Books'**
  String get stepFriendBooks;

  /// No description provided for @stepFriendBooksDesc.
  ///
  /// In en, this message translates to:
  /// **'Friend completes first bus trip'**
  String get stepFriendBooksDesc;

  /// No description provided for @stepEarn.
  ///
  /// In en, this message translates to:
  /// **'3. Earn Rewards'**
  String get stepEarn;

  /// No description provided for @bothGetReward.
  ///
  /// In en, this message translates to:
  /// **'You both get ₹{reward}'**
  String bothGetReward(String reward);

  /// No description provided for @yourReferralStats.
  ///
  /// In en, this message translates to:
  /// **'Your Referral Stats'**
  String get yourReferralStats;

  /// No description provided for @friendsInvited.
  ///
  /// In en, this message translates to:
  /// **'Friends Invited'**
  String get friendsInvited;

  /// No description provided for @tripsDone.
  ///
  /// In en, this message translates to:
  /// **'Trips Done'**
  String get tripsDone;

  /// No description provided for @totalEarned.
  ///
  /// In en, this message translates to:
  /// **'Total Earned'**
  String get totalEarned;

  /// No description provided for @rewardsHistory.
  ///
  /// In en, this message translates to:
  /// **'Rewards History'**
  String get rewardsHistory;

  /// No description provided for @noRewardsYet.
  ///
  /// In en, this message translates to:
  /// **'No rewards yet. Invite a friend to get started!'**
  String get noRewardsYet;

  /// No description provided for @thisDevice.
  ///
  /// In en, this message translates to:
  /// **'This device'**
  String get thisDevice;

  /// No description provided for @sessionActive.
  ///
  /// In en, this message translates to:
  /// **'Active'**
  String get sessionActive;

  /// No description provided for @sessionExpired.
  ///
  /// In en, this message translates to:
  /// **'Expired'**
  String get sessionExpired;

  /// No description provided for @loggedOut.
  ///
  /// In en, this message translates to:
  /// **'Logged out'**
  String get loggedOut;

  /// No description provided for @loginActivity.
  ///
  /// In en, this message translates to:
  /// **'Login Activity'**
  String get loginActivity;

  /// No description provided for @loginActivitySheetSub.
  ///
  /// In en, this message translates to:
  /// **'Devices that signed in to your account recently'**
  String get loginActivitySheetSub;

  /// No description provided for @deviceLoggedOut.
  ///
  /// In en, this message translates to:
  /// **'That device has been logged out.'**
  String get deviceLoggedOut;

  /// No description provided for @logOut.
  ///
  /// In en, this message translates to:
  /// **'Log out'**
  String get logOut;

  /// No description provided for @loggedOutOthers.
  ///
  /// In en, this message translates to:
  /// **'Logged out of {count} other device(s).'**
  String loggedOutOthers(String count);

  /// No description provided for @logOutAllOthers.
  ///
  /// In en, this message translates to:
  /// **'Log out of all other devices'**
  String get logOutAllOthers;

  /// No description provided for @fontSmall.
  ///
  /// In en, this message translates to:
  /// **'Small'**
  String get fontSmall;

  /// No description provided for @fontMedium.
  ///
  /// In en, this message translates to:
  /// **'Medium'**
  String get fontMedium;

  /// No description provided for @fontLarge.
  ///
  /// In en, this message translates to:
  /// **'Large'**
  String get fontLarge;

  /// No description provided for @language.
  ///
  /// In en, this message translates to:
  /// **'Language'**
  String get language;

  /// No description provided for @languageSub.
  ///
  /// In en, this message translates to:
  /// **'Choose your preferred language'**
  String get languageSub;

  /// No description provided for @languageNotSaved.
  ///
  /// In en, this message translates to:
  /// **'Language changed on this phone, but it could not be saved to your account.'**
  String get languageNotSaved;

  /// No description provided for @fontSize.
  ///
  /// In en, this message translates to:
  /// **'Font Size'**
  String get fontSize;

  /// No description provided for @fontPreview.
  ///
  /// In en, this message translates to:
  /// **'Book your bus ticket in a few taps'**
  String get fontPreview;

  /// No description provided for @fontNotSaved.
  ///
  /// In en, this message translates to:
  /// **'Font size changed on this phone, but it could not be saved to your account.'**
  String get fontNotSaved;

  /// No description provided for @settings.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get settings;

  /// No description provided for @settingsSub.
  ///
  /// In en, this message translates to:
  /// **'Manage your app preferences'**
  String get settingsSub;

  /// No description provided for @account.
  ///
  /// In en, this message translates to:
  /// **'Account'**
  String get account;

  /// No description provided for @personalInfoSub.
  ///
  /// In en, this message translates to:
  /// **'View and update your personal details'**
  String get personalInfoSub;

  /// No description provided for @manageFrequentTravelers.
  ///
  /// In en, this message translates to:
  /// **'Manage your frequent travelers'**
  String get manageFrequentTravelers;

  /// No description provided for @appPreferences.
  ///
  /// In en, this message translates to:
  /// **'App Preferences'**
  String get appPreferences;

  /// No description provided for @theme.
  ///
  /// In en, this message translates to:
  /// **'Theme'**
  String get theme;

  /// No description provided for @themeSub.
  ///
  /// In en, this message translates to:
  /// **'Light / Dark mode'**
  String get themeSub;

  /// No description provided for @fontSizeSub.
  ///
  /// In en, this message translates to:
  /// **'Adjust text size for better readability'**
  String get fontSizeSub;

  /// No description provided for @pushNotifications.
  ///
  /// In en, this message translates to:
  /// **'Push Notifications'**
  String get pushNotifications;

  /// No description provided for @pushNotificationsSub.
  ///
  /// In en, this message translates to:
  /// **'Get booking updates and offers'**
  String get pushNotificationsSub;

  /// No description provided for @emailNotifications.
  ///
  /// In en, this message translates to:
  /// **'Email Notifications'**
  String get emailNotifications;

  /// No description provided for @emailNotificationsSub.
  ///
  /// In en, this message translates to:
  /// **'Receive booking confirmations and offers'**
  String get emailNotificationsSub;

  /// No description provided for @smsNotifications.
  ///
  /// In en, this message translates to:
  /// **'SMS Notifications'**
  String get smsNotifications;

  /// No description provided for @smsNotificationsSub.
  ///
  /// In en, this message translates to:
  /// **'Get important alerts on your mobile'**
  String get smsNotificationsSub;

  /// No description provided for @security.
  ///
  /// In en, this message translates to:
  /// **'Security'**
  String get security;

  /// No description provided for @changePassword.
  ///
  /// In en, this message translates to:
  /// **'Change Password'**
  String get changePassword;

  /// No description provided for @changePasswordSub.
  ///
  /// In en, this message translates to:
  /// **'Update your account password'**
  String get changePasswordSub;

  /// No description provided for @biometricLogin.
  ///
  /// In en, this message translates to:
  /// **'Biometric Login'**
  String get biometricLogin;

  /// No description provided for @biometricLoginSub.
  ///
  /// In en, this message translates to:
  /// **'Use fingerprint or face ID'**
  String get biometricLoginSub;

  /// No description provided for @loginActivitySub.
  ///
  /// In en, this message translates to:
  /// **'View your recent login sessions'**
  String get loginActivitySub;

  /// No description provided for @supportLegal.
  ///
  /// In en, this message translates to:
  /// **'Support & Legal'**
  String get supportLegal;

  /// No description provided for @termsSub.
  ///
  /// In en, this message translates to:
  /// **'Read our terms of use'**
  String get termsSub;

  /// No description provided for @privacySub.
  ///
  /// In en, this message translates to:
  /// **'How we protect your data'**
  String get privacySub;

  /// No description provided for @aboutApp.
  ///
  /// In en, this message translates to:
  /// **'About {appName}'**
  String aboutApp(String appName);

  /// No description provided for @aboutAppSub.
  ///
  /// In en, this message translates to:
  /// **'App version and more information'**
  String get aboutAppSub;

  /// No description provided for @deleteAccount.
  ///
  /// In en, this message translates to:
  /// **'Delete Account'**
  String get deleteAccount;

  /// No description provided for @deleteAccountSub.
  ///
  /// In en, this message translates to:
  /// **'Permanently remove your account and data'**
  String get deleteAccountSub;

  /// No description provided for @deleteAccountQ.
  ///
  /// In en, this message translates to:
  /// **'Delete account?'**
  String get deleteAccountQ;

  /// No description provided for @deleteAccountBody.
  ///
  /// In en, this message translates to:
  /// **'Your profile, saved passengers, saved addresses and notifications will be deleted and you will be logged out on all devices. Past tickets are kept only as anonymous records for tax and refunds. This cannot be undone.'**
  String get deleteAccountBody;

  /// No description provided for @typeDeleteToConfirm.
  ///
  /// In en, this message translates to:
  /// **'Type DELETE to confirm'**
  String get typeDeleteToConfirm;

  /// No description provided for @delete.
  ///
  /// In en, this message translates to:
  /// **'Delete'**
  String get delete;

  /// No description provided for @accountDeleted.
  ///
  /// In en, this message translates to:
  /// **'Your account has been deleted.'**
  String get accountDeleted;

  /// No description provided for @raiseRequest.
  ///
  /// In en, this message translates to:
  /// **'Raise Request'**
  String get raiseRequest;

  /// No description provided for @category.
  ///
  /// In en, this message translates to:
  /// **'Category'**
  String get category;

  /// No description provided for @subject.
  ///
  /// In en, this message translates to:
  /// **'Subject'**
  String get subject;

  /// No description provided for @subjectHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. Refund not received'**
  String get subjectHint;

  /// No description provided for @describeProblem.
  ///
  /// In en, this message translates to:
  /// **'Describe the problem'**
  String get describeProblem;

  /// No description provided for @describeProblemHint.
  ///
  /// In en, this message translates to:
  /// **'Booking number, what happened, when…'**
  String get describeProblemHint;

  /// No description provided for @subjectMin.
  ///
  /// In en, this message translates to:
  /// **'Subject must be at least 5 characters.'**
  String get subjectMin;

  /// No description provided for @describeMin.
  ///
  /// In en, this message translates to:
  /// **'Please describe the problem (at least 10 characters).'**
  String get describeMin;

  /// No description provided for @requestRaised.
  ///
  /// In en, this message translates to:
  /// **'Request {ticketNo} raised. Our team will get back to you shortly.'**
  String requestRaised(String ticketNo);

  /// No description provided for @sending.
  ///
  /// In en, this message translates to:
  /// **'Sending…'**
  String get sending;

  /// No description provided for @submit.
  ///
  /// In en, this message translates to:
  /// **'Submit'**
  String get submit;

  /// No description provided for @couldNotOpen.
  ///
  /// In en, this message translates to:
  /// **'Could not open {what} on this phone.'**
  String couldNotOpen(String what);

  /// No description provided for @theDialer.
  ///
  /// In en, this message translates to:
  /// **'the dialer'**
  String get theDialer;

  /// No description provided for @yourEmailApp.
  ///
  /// In en, this message translates to:
  /// **'your email app'**
  String get yourEmailApp;

  /// No description provided for @sendFeedback.
  ///
  /// In en, this message translates to:
  /// **'Send Feedback'**
  String get sendFeedback;

  /// No description provided for @feedbackHint.
  ///
  /// In en, this message translates to:
  /// **'Share your experience or suggestions...'**
  String get feedbackHint;

  /// No description provided for @feedbackMin.
  ///
  /// In en, this message translates to:
  /// **'Please write a little more (at least 5 characters).'**
  String get feedbackMin;

  /// No description provided for @thanksFeedback.
  ///
  /// In en, this message translates to:
  /// **'Thanks for your feedback!'**
  String get thanksFeedback;

  /// No description provided for @faqTitle.
  ///
  /// In en, this message translates to:
  /// **'Frequently Asked Questions'**
  String get faqTitle;

  /// No description provided for @helpSupportHeaderSub.
  ///
  /// In en, this message translates to:
  /// **'We\'re here to help you, anytime!'**
  String get helpSupportHeaderSub;

  /// No description provided for @howCanWeHelp.
  ///
  /// In en, this message translates to:
  /// **'How can we help you?'**
  String get howCanWeHelp;

  /// No description provided for @helpCardSub.
  ///
  /// In en, this message translates to:
  /// **'Get support for booking, payments, refunds and more.'**
  String get helpCardSub;

  /// No description provided for @callUs.
  ///
  /// In en, this message translates to:
  /// **'Call Us'**
  String get callUs;

  /// No description provided for @chatWithUs.
  ///
  /// In en, this message translates to:
  /// **'Chat with us'**
  String get chatWithUs;

  /// No description provided for @emailUs.
  ///
  /// In en, this message translates to:
  /// **'Email Us'**
  String get emailUs;

  /// No description provided for @liveChat.
  ///
  /// In en, this message translates to:
  /// **'Live Chat'**
  String get liveChat;

  /// No description provided for @comingSoonShort.
  ///
  /// In en, this message translates to:
  /// **'Coming soon'**
  String get comingSoonShort;

  /// No description provided for @faqsTitle.
  ///
  /// In en, this message translates to:
  /// **'Frequently Asked Questions (FAQs)'**
  String get faqsTitle;

  /// No description provided for @myRequests.
  ///
  /// In en, this message translates to:
  /// **'My Requests'**
  String get myRequests;

  /// No description provided for @myRequestsHelpSub.
  ///
  /// In en, this message translates to:
  /// **'Track replies on your support requests'**
  String get myRequestsHelpSub;

  /// No description provided for @sendFeedbackSub.
  ///
  /// In en, this message translates to:
  /// **'Share your experience and suggestions'**
  String get sendFeedbackSub;

  /// No description provided for @aboutUs.
  ///
  /// In en, this message translates to:
  /// **'About Us'**
  String get aboutUs;

  /// No description provided for @knowMoreAbout.
  ///
  /// In en, this message translates to:
  /// **'Know more about {appName}'**
  String knowMoreAbout(String appName);

  /// No description provided for @privacyHelpSub.
  ///
  /// In en, this message translates to:
  /// **'How we collect, use and protect your data'**
  String get privacyHelpSub;

  /// No description provided for @termsHelpSub.
  ///
  /// In en, this message translates to:
  /// **'Rules and guidelines for using {appName}'**
  String termsHelpSub(String appName);

  /// No description provided for @stillNeedHelp.
  ///
  /// In en, this message translates to:
  /// **'Still need help?'**
  String get stillNeedHelp;

  /// No description provided for @stillNeedHelpSub.
  ///
  /// In en, this message translates to:
  /// **'Raise a support request and our team will get back shortly.'**
  String get stillNeedHelpSub;

  /// No description provided for @myRequestsSub.
  ///
  /// In en, this message translates to:
  /// **'Track your support requests'**
  String get myRequestsSub;

  /// No description provided for @noRequestsYet.
  ///
  /// In en, this message translates to:
  /// **'No requests yet'**
  String get noRequestsYet;

  /// No description provided for @noRequestsSub.
  ///
  /// In en, this message translates to:
  /// **'Raise a request for any booking, payment or refund problem.'**
  String get noRequestsSub;

  /// No description provided for @loadingDots.
  ///
  /// In en, this message translates to:
  /// **'Loading…'**
  String get loadingDots;

  /// No description provided for @repliesCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 reply} other{{count} replies}}'**
  String repliesCount(int count);

  /// No description provided for @writeMessageFirst.
  ///
  /// In en, this message translates to:
  /// **'Write a message first.'**
  String get writeMessageFirst;

  /// No description provided for @raisedOn.
  ///
  /// In en, this message translates to:
  /// **'Raised {date}'**
  String raisedOn(String date);

  /// No description provided for @bookingNoValue.
  ///
  /// In en, this message translates to:
  /// **'Booking {no}'**
  String bookingNoValue(String no);

  /// No description provided for @supportWillReply.
  ///
  /// In en, this message translates to:
  /// **'Our support team will reply here. You will also get a notification.'**
  String get supportWillReply;

  /// No description provided for @lazyBusSupport.
  ///
  /// In en, this message translates to:
  /// **'LazyBus Support'**
  String get lazyBusSupport;

  /// No description provided for @you.
  ///
  /// In en, this message translates to:
  /// **'You'**
  String get you;

  /// No description provided for @requestClosed.
  ///
  /// In en, this message translates to:
  /// **'This request is closed. Raise a new one if you still need help.'**
  String get requestClosed;

  /// No description provided for @writeReply.
  ///
  /// In en, this message translates to:
  /// **'Write a reply…'**
  String get writeReply;

  /// No description provided for @lastUpdated.
  ///
  /// In en, this message translates to:
  /// **'Last updated {date}'**
  String lastUpdated(String date);

  /// No description provided for @cancellationPolicy.
  ///
  /// In en, this message translates to:
  /// **'Cancellation Policy'**
  String get cancellationPolicy;

  /// No description provided for @contactUs.
  ///
  /// In en, this message translates to:
  /// **'Contact Us'**
  String get contactUs;

  /// No description provided for @staticPrivacyBody.
  ///
  /// In en, this message translates to:
  /// **'{appName} respects your privacy. We collect only the details needed to book bus tickets, send boarding alerts, and process refunds securely.\n\n• Phone number & email are used for OTP login and ticket delivery.\n• Payment information is processed through encrypted gateways.\n• We never sell or share your personal details with third parties.'**
  String staticPrivacyBody(String appName);

  /// No description provided for @staticTermsBody.
  ///
  /// In en, this message translates to:
  /// **'Welcome to {appName}.\n\n• Passengers must carry a valid Govt. photo ID during bus travel.\n• Reach your boarding point 15–20 minutes prior to departure.\n• Free cancellation is allowed up to 4 hours before departure unless specified otherwise by the bus operator.'**
  String staticTermsBody(String appName);

  /// No description provided for @staticAboutBody.
  ///
  /// In en, this message translates to:
  /// **'{appName} by {company} makes intercity bus travel across India simple, fast, and reliable.\n\nSearch buses, pick your preferred seats, choose convenient boarding & dropping points, apply coupons, and get instant E-Tickets.\n\nSupport: {email}\nPhone: {phone}'**
  String staticAboutBody(
    String appName,
    String company,
    String email,
    String phone,
  );

  /// No description provided for @pmCouldNotOpenTicket.
  ///
  /// In en, this message translates to:
  /// **'Could not open the ticket.'**
  String get pmCouldNotOpenTicket;

  /// No description provided for @pmRefundDetails.
  ///
  /// In en, this message translates to:
  /// **'Refund details'**
  String get pmRefundDetails;

  /// No description provided for @pmPaymentDetails.
  ///
  /// In en, this message translates to:
  /// **'Payment details'**
  String get pmPaymentDetails;

  /// No description provided for @pmStatus.
  ///
  /// In en, this message translates to:
  /// **'Status'**
  String get pmStatus;

  /// No description provided for @pmFailed.
  ///
  /// In en, this message translates to:
  /// **'Failed'**
  String get pmFailed;

  /// No description provided for @pmSuccessful.
  ///
  /// In en, this message translates to:
  /// **'Successful'**
  String get pmSuccessful;

  /// No description provided for @pmMethod.
  ///
  /// In en, this message translates to:
  /// **'Method'**
  String get pmMethod;

  /// No description provided for @pmDate.
  ///
  /// In en, this message translates to:
  /// **'Date'**
  String get pmDate;

  /// No description provided for @pmTrip.
  ///
  /// In en, this message translates to:
  /// **'Trip'**
  String get pmTrip;

  /// No description provided for @pmTravelDate.
  ///
  /// In en, this message translates to:
  /// **'Travel date'**
  String get pmTravelDate;

  /// No description provided for @pmBooking.
  ///
  /// In en, this message translates to:
  /// **'Booking'**
  String get pmBooking;

  /// No description provided for @pmPnr.
  ///
  /// In en, this message translates to:
  /// **'PNR'**
  String get pmPnr;

  /// No description provided for @pmReference.
  ///
  /// In en, this message translates to:
  /// **'Reference'**
  String get pmReference;

  /// No description provided for @pmReferenceCopied.
  ///
  /// In en, this message translates to:
  /// **'Reference copied'**
  String get pmReferenceCopied;

  /// No description provided for @pmRefundNote.
  ///
  /// In en, this message translates to:
  /// **'Refunds reach your original payment method in 5–7 working days. If it has not arrived after that, share this reference with your bank or with us.'**
  String get pmRefundNote;

  /// No description provided for @pmViewTicket.
  ///
  /// In en, this message translates to:
  /// **'View ticket'**
  String get pmViewTicket;

  /// No description provided for @pmRefund.
  ///
  /// In en, this message translates to:
  /// **'Refund'**
  String get pmRefund;

  /// No description provided for @pmPaid.
  ///
  /// In en, this message translates to:
  /// **'Paid'**
  String get pmPaid;

  /// No description provided for @pmEntryLine.
  ///
  /// In en, this message translates to:
  /// **'{kind} via {method} • {date}'**
  String pmEntryLine(String kind, String method, String date);

  /// No description provided for @pmSubtitle.
  ///
  /// In en, this message translates to:
  /// **'How you pay, and your payments & refunds'**
  String get pmSubtitle;

  /// No description provided for @pmPayYourWay.
  ///
  /// In en, this message translates to:
  /// **'Pay your way at checkout'**
  String get pmPayYourWay;

  /// No description provided for @pmUpi.
  ///
  /// In en, this message translates to:
  /// **'UPI'**
  String get pmUpi;

  /// No description provided for @pmCards.
  ///
  /// In en, this message translates to:
  /// **'Cards'**
  String get pmCards;

  /// No description provided for @pmNetBanking.
  ///
  /// In en, this message translates to:
  /// **'Net Banking'**
  String get pmNetBanking;

  /// No description provided for @pmWallets.
  ///
  /// In en, this message translates to:
  /// **'Wallets'**
  String get pmWallets;

  /// No description provided for @pmSecureNote.
  ///
  /// In en, this message translates to:
  /// **'Payments are processed securely by Razorpay. LazyBus never stores your card or UPI details, so there is nothing saved here to remove.'**
  String get pmSecureNote;

  /// No description provided for @pmTotalPaid.
  ///
  /// In en, this message translates to:
  /// **'Total paid'**
  String get pmTotalPaid;

  /// No description provided for @pmTotalRefunded.
  ///
  /// In en, this message translates to:
  /// **'Total refunded'**
  String get pmTotalRefunded;

  /// No description provided for @pmHistory.
  ///
  /// In en, this message translates to:
  /// **'Payment History'**
  String get pmHistory;

  /// No description provided for @pmPayments.
  ///
  /// In en, this message translates to:
  /// **'Payments'**
  String get pmPayments;

  /// No description provided for @pmRefunds.
  ///
  /// In en, this message translates to:
  /// **'Refunds'**
  String get pmRefunds;

  /// No description provided for @pmNoRefunds.
  ///
  /// In en, this message translates to:
  /// **'No refunds yet.'**
  String get pmNoRefunds;

  /// No description provided for @pmNoPayments.
  ///
  /// In en, this message translates to:
  /// **'No payments yet. Your ticket payments will show here.'**
  String get pmNoPayments;

  /// No description provided for @pmMethodCard.
  ///
  /// In en, this message translates to:
  /// **'Card'**
  String get pmMethodCard;

  /// No description provided for @pmMethodWallet.
  ///
  /// In en, this message translates to:
  /// **'Wallet'**
  String get pmMethodWallet;

  /// No description provided for @pmMethodCash.
  ///
  /// In en, this message translates to:
  /// **'Cash'**
  String get pmMethodCash;

  /// No description provided for @pmMethodOnline.
  ///
  /// In en, this message translates to:
  /// **'Online'**
  String get pmMethodOnline;

  /// No description provided for @pmBookingNo.
  ///
  /// In en, this message translates to:
  /// **'Booking {no}'**
  String pmBookingNo(String no);

  /// No description provided for @lcSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Ask us anything about your trip'**
  String get lcSubtitle;

  /// No description provided for @lcChatLine.
  ///
  /// In en, this message translates to:
  /// **'Chat {no} • {status}'**
  String lcChatLine(String no, String status);

  /// No description provided for @lcGreeting.
  ///
  /// In en, this message translates to:
  /// **'Hi! 👋 This is LazyBus Support. Tell us how we can help — booking, payment, refund or your trip. Our team will reply here as soon as possible.'**
  String get lcGreeting;

  /// No description provided for @lcWaiting.
  ///
  /// In en, this message translates to:
  /// **'Waiting for our team… You will also get a notification when we reply.'**
  String get lcWaiting;

  /// No description provided for @lcNewChat.
  ///
  /// In en, this message translates to:
  /// **'Start a new chat'**
  String get lcNewChat;

  /// No description provided for @lcResolved.
  ///
  /// In en, this message translates to:
  /// **'Resolved'**
  String get lcResolved;

  /// No description provided for @lcClosed.
  ///
  /// In en, this message translates to:
  /// **'Closed'**
  String get lcClosed;

  /// No description provided for @lcReplying.
  ///
  /// In en, this message translates to:
  /// **'Support is replying'**
  String get lcReplying;

  /// No description provided for @lcWaitingSupport.
  ///
  /// In en, this message translates to:
  /// **'Waiting for support'**
  String get lcWaitingSupport;

  /// No description provided for @lcSupportName.
  ///
  /// In en, this message translates to:
  /// **'LazyBus Support'**
  String get lcSupportName;

  /// No description provided for @lcHintNew.
  ///
  /// In en, this message translates to:
  /// **'Type to start a new chat…'**
  String get lcHintNew;

  /// No description provided for @lcHint.
  ///
  /// In en, this message translates to:
  /// **'Type a message…'**
  String get lcHint;

  /// No description provided for @chatNow.
  ///
  /// In en, this message translates to:
  /// **'Chat now'**
  String get chatNow;

  /// No description provided for @themeLightName.
  ///
  /// In en, this message translates to:
  /// **'Light'**
  String get themeLightName;

  /// No description provided for @themeDark.
  ///
  /// In en, this message translates to:
  /// **'Dark'**
  String get themeDark;

  /// No description provided for @themeSystem.
  ///
  /// In en, this message translates to:
  /// **'Phone setting'**
  String get themeSystem;

  /// No description provided for @themeSystemSub.
  ///
  /// In en, this message translates to:
  /// **'Light or dark, same as your phone'**
  String get themeSystemSub;

  /// No description provided for @themeSaveFailed.
  ///
  /// In en, this message translates to:
  /// **'Theme changed on this phone, but it could not be saved to your account.'**
  String get themeSaveFailed;

  /// No description provided for @errTryLater.
  ///
  /// In en, this message translates to:
  /// **'Something went wrong. Please try again in a moment.'**
  String get errTryLater;

  /// No description provided for @errAdminAccount.
  ///
  /// In en, this message translates to:
  /// **'This is a LazyBus admin account. Please log in with a customer account to book tickets.'**
  String get errAdminAccount;

  /// No description provided for @searchCity.
  ///
  /// In en, this message translates to:
  /// **'Search city'**
  String get searchCity;

  /// No description provided for @noCityFound.
  ///
  /// In en, this message translates to:
  /// **'No city found. Try another name.'**
  String get noCityFound;

  /// No description provided for @selectCity.
  ///
  /// In en, this message translates to:
  /// **'Select city'**
  String get selectCity;

  /// No description provided for @pickFromTo.
  ///
  /// In en, this message translates to:
  /// **'Please choose both From and To cities.'**
  String get pickFromTo;

  /// No description provided for @rewardPercentOf.
  ///
  /// In en, this message translates to:
  /// **'{pct}% of the first trip'**
  String rewardPercentOf(String pct);

  /// No description provided for @rewardUpTo.
  ///
  /// In en, this message translates to:
  /// **' (up to ₹{max})'**
  String rewardUpTo(String max);

  /// No description provided for @referGetPerFriend.
  ///
  /// In en, this message translates to:
  /// **'Get {reward} for every friend who completes their first bus trip.'**
  String referGetPerFriend(String reward);

  /// No description provided for @referFriendGets.
  ///
  /// In en, this message translates to:
  /// **'Your friend gets {reward} after their first trip.'**
  String referFriendGets(String reward);

  /// No description provided for @youGetReward.
  ///
  /// In en, this message translates to:
  /// **'You get {reward}'**
  String youGetReward(String reward);

  /// No description provided for @referEarnReward.
  ///
  /// In en, this message translates to:
  /// **'Refer & Earn {reward}'**
  String referEarnReward(String reward);

  /// No description provided for @inviteFriendsDescReward.
  ///
  /// In en, this message translates to:
  /// **'Invite your friends to LazyBus and earn {reward} on their first trip.'**
  String inviteFriendsDescReward(String reward);

  /// No description provided for @referPaused.
  ///
  /// In en, this message translates to:
  /// **'Refer & Earn is paused right now. Rewards already promised will still be given.'**
  String get referPaused;

  /// No description provided for @referTerms.
  ///
  /// In en, this message translates to:
  /// **'Terms & Conditions'**
  String get referTerms;

  /// No description provided for @referMinTrip.
  ///
  /// In en, this message translates to:
  /// **'The first trip must cost at least ₹{amount}.'**
  String referMinTrip(String amount);

  /// No description provided for @pressBackToExit.
  ///
  /// In en, this message translates to:
  /// **'Press back again to exit'**
  String get pressBackToExit;

  /// No description provided for @loginToBook.
  ///
  /// In en, this message translates to:
  /// **'Please login first to book your ticket.'**
  String get loginToBook;

  /// No description provided for @loginToContinue.
  ///
  /// In en, this message translates to:
  /// **'Please login first to continue.'**
  String get loginToContinue;

  /// No description provided for @loginToSeeBookings.
  ///
  /// In en, this message translates to:
  /// **'Please login first to see your bookings.'**
  String get loginToSeeBookings;

  /// No description provided for @loginToSeeProfile.
  ///
  /// In en, this message translates to:
  /// **'Please login first to see your profile.'**
  String get loginToSeeProfile;

  /// No description provided for @loginMethodsTitle.
  ///
  /// In en, this message translates to:
  /// **'Choose how to continue'**
  String get loginMethodsTitle;

  /// No description provided for @loginSkipHint.
  ///
  /// In en, this message translates to:
  /// **'You can browse buses without logging in.'**
  String get loginSkipHint;

  /// No description provided for @useMyLocation.
  ///
  /// In en, this message translates to:
  /// **'Use my current location'**
  String get useMyLocation;

  /// No description provided for @useMyLocationSub.
  ///
  /// In en, this message translates to:
  /// **'Fill the address automatically'**
  String get useMyLocationSub;

  /// No description provided for @locating.
  ///
  /// In en, this message translates to:
  /// **'Finding your location…'**
  String get locating;

  /// No description provided for @locationOff.
  ///
  /// In en, this message translates to:
  /// **'Please turn on location (GPS) and try again.'**
  String get locationOff;

  /// No description provided for @locationDenied.
  ///
  /// In en, this message translates to:
  /// **'Location permission is needed to fill the address. You can also type it.'**
  String get locationDenied;

  /// No description provided for @locationBlocked.
  ///
  /// In en, this message translates to:
  /// **'Location is blocked for LazyBus. Allow it in phone settings.'**
  String get locationBlocked;

  /// No description provided for @locationFilled.
  ///
  /// In en, this message translates to:
  /// **'Address filled from your location. Please check it once.'**
  String get locationFilled;

  /// No description provided for @locationFailed.
  ///
  /// In en, this message translates to:
  /// **'Could not find your address. Please type it.'**
  String get locationFailed;

  /// No description provided for @openPhoneSettings.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get openPhoneSettings;

  /// No description provided for @logoutConfirmTitle.
  ///
  /// In en, this message translates to:
  /// **'Log out?'**
  String get logoutConfirmTitle;

  /// No description provided for @logoutConfirmBody.
  ///
  /// In en, this message translates to:
  /// **'Are you sure you want to log out?'**
  String get logoutConfirmBody;

  /// No description provided for @yesLogout.
  ///
  /// In en, this message translates to:
  /// **'Yes, log out'**
  String get yesLogout;

  /// No description provided for @moreSection.
  ///
  /// In en, this message translates to:
  /// **'More'**
  String get moreSection;

  /// No description provided for @requestCancelQ.
  ///
  /// In en, this message translates to:
  /// **'Request cancellation?'**
  String get requestCancelQ;

  /// No description provided for @cancelRequestNote.
  ///
  /// In en, this message translates to:
  /// **'Our team will check your request. Once it is approved, the ticket is cancelled and the refund goes to your original payment method in 5–7 working days. The convenience fee is not refunded.'**
  String get cancelRequestNote;

  /// No description provided for @refundIfApproved.
  ///
  /// In en, this message translates to:
  /// **'Refund if approved'**
  String get refundIfApproved;

  /// No description provided for @sendRequest.
  ///
  /// In en, this message translates to:
  /// **'Send request'**
  String get sendRequest;

  /// No description provided for @cancelRequestSent.
  ///
  /// In en, this message translates to:
  /// **'Cancellation request sent. We will tell you as soon as it is approved.'**
  String get cancelRequestSent;

  /// No description provided for @cancelPending.
  ///
  /// In en, this message translates to:
  /// **'Cancellation requested'**
  String get cancelPending;

  /// No description provided for @cancelPendingSub.
  ///
  /// In en, this message translates to:
  /// **'Waiting for approval. Your ticket is still valid.'**
  String get cancelPendingSub;

  /// No description provided for @cancelRejectedTitle.
  ///
  /// In en, this message translates to:
  /// **'Cancellation not approved'**
  String get cancelRejectedTitle;

  /// No description provided for @cancelRejectedSub.
  ///
  /// In en, this message translates to:
  /// **'Your ticket is still confirmed.'**
  String get cancelRejectedSub;

  /// No description provided for @withdrawRequest.
  ///
  /// In en, this message translates to:
  /// **'Withdraw'**
  String get withdrawRequest;

  /// No description provided for @withdrawRequestQ.
  ///
  /// In en, this message translates to:
  /// **'Withdraw your cancellation request? Your ticket stays confirmed.'**
  String get withdrawRequestQ;

  /// No description provided for @requestWithdrawn.
  ///
  /// In en, this message translates to:
  /// **'Request withdrawn. Your ticket stays confirmed.'**
  String get requestWithdrawn;

  /// No description provided for @cancelRequestedBtn.
  ///
  /// In en, this message translates to:
  /// **'Requested'**
  String get cancelRequestedBtn;

  /// No description provided for @districtWord.
  ///
  /// In en, this message translates to:
  /// **'District'**
  String get districtWord;

  /// No description provided for @recommendedForYou.
  ///
  /// In en, this message translates to:
  /// **'Recommended for you'**
  String get recommendedForYou;

  /// No description provided for @busesNearPlace.
  ///
  /// In en, this message translates to:
  /// **'Buses near {place}'**
  String busesNearPlace(String place);

  /// No description provided for @boardAt.
  ///
  /// In en, this message translates to:
  /// **'Board at {stop}'**
  String boardAt(String stop);

  /// No description provided for @addAddressForBuses.
  ///
  /// In en, this message translates to:
  /// **'See buses near you'**
  String get addAddressForBuses;

  /// No description provided for @addAddressForBusesSub.
  ///
  /// In en, this message translates to:
  /// **'Add your address and we will show routes from your area.'**
  String get addAddressForBusesSub;

  /// No description provided for @inviteLinkCopied.
  ///
  /// In en, this message translates to:
  /// **'Invite message with the Play Store link copied.'**
  String get inviteLinkCopied;

  /// No description provided for @appNotInstalled.
  ///
  /// In en, this message translates to:
  /// **'{app} is not installed. Invite message copied, paste it anywhere.'**
  String appNotInstalled(String app);

  /// No description provided for @busRunningLate.
  ///
  /// In en, this message translates to:
  /// **'Bus is running about {minutes} min late'**
  String busRunningLate(String minutes);

  /// No description provided for @tripHelp.
  ///
  /// In en, this message translates to:
  /// **'Trip help'**
  String get tripHelp;

  /// No description provided for @openMap.
  ///
  /// In en, this message translates to:
  /// **'Open map'**
  String get openMap;

  /// No description provided for @callPickup.
  ///
  /// In en, this message translates to:
  /// **'Call pickup'**
  String get callPickup;

  /// No description provided for @driverRole.
  ///
  /// In en, this message translates to:
  /// **'Driver'**
  String get driverRole;

  /// No description provided for @conductorRole.
  ///
  /// In en, this message translates to:
  /// **'Conductor'**
  String get conductorRole;

  /// No description provided for @callAction.
  ///
  /// In en, this message translates to:
  /// **'Call'**
  String get callAction;

  /// No description provided for @nextAvailableOn.
  ///
  /// In en, this message translates to:
  /// **'Next bus on {date}'**
  String nextAvailableOn(String date);

  /// No description provided for @noBusTryDate.
  ///
  /// In en, this message translates to:
  /// **'No bus on this date. Try {date}'**
  String noBusTryDate(String date);

  /// No description provided for @cancelWhoQ.
  ///
  /// In en, this message translates to:
  /// **'Which passengers are cancelling?'**
  String get cancelWhoQ;

  /// No description provided for @cancelledRefundOnWay.
  ///
  /// In en, this message translates to:
  /// **'Cancelled. Refund of {amount} is on its way.'**
  String cancelledRefundOnWay(String amount);

  /// No description provided for @arrivesLeaves.
  ///
  /// In en, this message translates to:
  /// **'Arrives {arrive} • leaves {leave}'**
  String arrivesLeaves(String arrive, String leave);

  /// No description provided for @loginOrSignUp.
  ///
  /// In en, this message translates to:
  /// **'Login or Sign up'**
  String get loginOrSignUp;

  /// No description provided for @loginOrSignUpSub.
  ///
  /// In en, this message translates to:
  /// **'New to LazyBus? Your account is made for you on the first login.'**
  String get loginOrSignUpSub;

  /// No description provided for @continueWithEmail.
  ///
  /// In en, this message translates to:
  /// **'Continue with Email'**
  String get continueWithEmail;

  /// No description provided for @completeProfileTitle.
  ///
  /// In en, this message translates to:
  /// **'Almost done!'**
  String get completeProfileTitle;

  /// No description provided for @completeProfileSub.
  ///
  /// In en, this message translates to:
  /// **'Add your name and mobile number. They go on your tickets.'**
  String get completeProfileSub;

  /// No description provided for @mobileNumber.
  ///
  /// In en, this message translates to:
  /// **'Mobile Number'**
  String get mobileNumber;

  /// No description provided for @verifiedTag.
  ///
  /// In en, this message translates to:
  /// **'Verified'**
  String get verifiedTag;

  /// No description provided for @saveContinue.
  ///
  /// In en, this message translates to:
  /// **'Save & Continue'**
  String get saveContinue;

  /// No description provided for @useAnotherAccount.
  ///
  /// In en, this message translates to:
  /// **'Use another account'**
  String get useAnotherAccount;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'hi'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'hi':
      return AppLocalizationsHi();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
