// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Hindi (`hi`).
class AppLocalizationsHi extends AppLocalizations {
  AppLocalizationsHi([String locale = 'hi']) : super(locale);

  @override
  String get monthsShort =>
      'जन,फ़र,मार्च,अप्रै,मई,जून,जुला,अग,सित,अक्टू,नव,दिस';

  @override
  String get weekdaysShort => 'सोम,मंगल,बुध,गुरु,शुक्र,शनि,रवि';

  @override
  String get errNoInternet =>
      'इंटरनेट कनेक्शन नहीं है। कृपया अपना नेटवर्क जाँचें।';

  @override
  String get errServerSlow =>
      'सर्वर बहुत समय ले रहा है। कृपया फिर से कोशिश करें।';

  @override
  String get errServerUnreachable =>
      'सर्वर से संपर्क नहीं हो सका। कृपया फिर से कोशिश करें।';

  @override
  String errSomethingWrongCode(String code) {
    return 'कुछ गड़बड़ हो गई ($code)।';
  }

  @override
  String get errGoogleNoAccount =>
      'Google से आपका अकाउंट नहीं मिला। कृपया फिर से कोशिश करें।';

  @override
  String get errGoogleUnavailable =>
      'Google लॉगिन अभी उपलब्ध नहीं है। कृपया Email का उपयोग करें।';

  @override
  String get errGoogleFailed =>
      'Google लॉगिन नहीं हो सका। फिर से कोशिश करें या Email का उपयोग करें।';

  @override
  String get errLoginFailed => 'लॉगिन नहीं हो सका। कृपया फिर से कोशिश करें।';

  @override
  String get errInvalidMobile => 'कृपया सही 10 अंकों का मोबाइल नंबर डालें।';

  @override
  String get errWrongOtp => 'गलत OTP। कृपया जाँचकर फिर से कोशिश करें।';

  @override
  String get errOtpExpired =>
      'यह OTP समाप्त हो गया है। OTP दोबारा भेजें पर टैप करें।';

  @override
  String get errTooManyAttempts =>
      'बहुत ज़्यादा कोशिशें हो गईं। बाद में कोशिश करें या Email का उपयोग करें।';

  @override
  String get errCheckInternet =>
      'सर्वर से संपर्क नहीं हो सका। इंटरनेट जाँचें और फिर से कोशिश करें।';

  @override
  String get errPhoneOtpUnavailable =>
      'मोबाइल OTP लॉगिन अभी उपलब्ध नहीं है। कृपया Email का उपयोग करें।';

  @override
  String get view => 'देखें';

  @override
  String get supportCatBooking => 'बुकिंग';

  @override
  String get supportCatPayment => 'भुगतान';

  @override
  String get supportCatRefund => 'रिफंड';

  @override
  String get supportCatCancellation => 'कैंसलेशन';

  @override
  String get supportCatBusService => 'बस सेवा';

  @override
  String get supportCatAccount => 'अकाउंट / लॉगिन';

  @override
  String get supportCatApp => 'ऐप में समस्या';

  @override
  String get supportCatOther => 'अन्य';

  @override
  String get statusOpen => 'खुला';

  @override
  String get statusInProgress => 'प्रगति पर';

  @override
  String get statusResolved => 'हल हो गया';

  @override
  String get statusClosed => 'बंद';

  @override
  String get upperDeck => 'ऊपरी डेक';

  @override
  String get lowerDeck => 'निचला डेक';

  @override
  String get addressHome => 'घर';

  @override
  String get addressWork => 'ऑफ़िस';

  @override
  String get addressOther => 'अन्य';

  @override
  String nearLandmark(String landmark) {
    return '$landmark के पास';
  }

  @override
  String get unknownDevice => 'अज्ञात डिवाइस';

  @override
  String percentOff(String value) {
    return '$value% छूट';
  }

  @override
  String rupeesOff(String value) {
    return '₹$value छूट';
  }

  @override
  String plusDays(String time, String days) {
    return '$time (+$days दिन)';
  }

  @override
  String seatSuffix(String seat) {
    return ' – सीट $seat';
  }

  @override
  String get appTagline => 'अपनी यात्रा बुक करें, बिना किसी झंझट के!';

  @override
  String reviewsCount(String count) {
    return '($count रिव्यू)';
  }

  @override
  String get newBadge => '✨ नया';

  @override
  String get plusOneDay => '+1 दिन';

  @override
  String get statusUpcoming => 'आने वाली';

  @override
  String get statusTravelled => 'यात्रा हो गई';

  @override
  String get statusCompleted => 'पूरी हुई';

  @override
  String get statusCancelled => 'रद्द';

  @override
  String comingSoon(String what) {
    return '$what जल्द आ रहा है।';
  }

  @override
  String get thisFeature => 'यह सुविधा';

  @override
  String get couldNotLoadCities => 'शहर लोड नहीं हो सके।';

  @override
  String get tryAgain => 'फिर से कोशिश करें';

  @override
  String get noRoutesRunning => 'अभी कोई रूट नहीं चल रहा है।';

  @override
  String get navHome => 'होम';

  @override
  String get navSearch => 'खोजें';

  @override
  String get navMyBookings => 'मेरी बुकिंग';

  @override
  String get navOffers => 'ऑफ़र';

  @override
  String get navProfile => 'प्रोफ़ाइल';

  @override
  String get splashFastBooking => 'तेज़\nबुकिंग';

  @override
  String get splashSecurePayments => 'सुरक्षित\nभुगतान';

  @override
  String get splashExcitingOffers => 'शानदार\nऑफ़र';

  @override
  String get splashSupport => '24×7\nसहायता';

  @override
  String get splashCoaches => 'पूरे भारत में AC और स्लीपर बसें';

  @override
  String get loading => 'लोड हो रहा है...';

  @override
  String get skip => 'छोड़ें';

  @override
  String get onbTravelSmart => 'समझदारी से सफ़र\nबेहतर सफ़र';

  @override
  String get onbBookAnytime => 'भारत में कहीं भी, कभी भी\nबस टिकट बुक करें';

  @override
  String get onbSafeJourneys => 'सुरक्षित, आरामदायक और समय पर बस यात्रा';

  @override
  String get onbFastBooking => 'सेकंडों में तेज़ बुकिंग';

  @override
  String get onbSecureTransactions => 'सुरक्षित और भरोसेमंद लेन-देन';

  @override
  String get onbOffers => 'शानदार ऑफ़र और छूट';

  @override
  String get onbSupport => '24×7 ग्राहक सहायता';

  @override
  String get onbBusTicket => 'बस टिकट';

  @override
  String get bookingConfirmed => 'बुकिंग कन्फ़र्म';

  @override
  String get onbEasyConvenient => 'आसान और सुविधाजनक';

  @override
  String get onbBooking => 'बुकिंग';

  @override
  String get onbYourJourney => 'आपकी यात्रा';

  @override
  String get onbOurPriority => 'हमारी प्राथमिकता';

  @override
  String onbExploreIndia(String appName) {
    return '$appName के साथ भारत घूमें ❤️';
  }

  @override
  String get onbLetsGetStarted => 'चलिए शुरू करें!';

  @override
  String get onbFirstTicket =>
      'अपना पहला बस टिकट बुक करें\nऔर आज ही अपनी यात्रा शुरू करें।';

  @override
  String get getStarted => 'शुरू करें';

  @override
  String get skipForNow => 'अभी छोड़ें';

  @override
  String get forgotPassword => 'पासवर्ड भूल गए';

  @override
  String get forgotSubtitle => 'OTP से पुष्टि करके अपना पासवर्ड रीसेट करें';

  @override
  String get accountRecovery => 'अकाउंट रिकवरी';

  @override
  String get forgotHint =>
      'OTP पाने के लिए अपना रजिस्टर्ड मोबाइल नंबर या ईमेल पता डालें।';

  @override
  String get mobileOrEmail => 'मोबाइल नंबर या ईमेल';

  @override
  String get sendRecoveryOtp => 'रिकवरी OTP भेजें';

  @override
  String sendingOtpTo(String phone) {
    return '+91 $phone पर OTP भेजा जा रहा है…';
  }

  @override
  String get errInvalidEmail => 'कृपया सही ईमेल पता डालें।';

  @override
  String get enterMobileNumber => 'मोबाइल नंबर डालें';

  @override
  String get otpWillBeSent =>
      'आपका नंबर सत्यापित करने के लिए हम 6 अंकों का OTP भेजेंगे';

  @override
  String get sendOtp => 'OTP भेजें';

  @override
  String get loginWithEmail => 'ईमेल से लॉगिन करें';

  @override
  String get sendEmailOtp => 'ईमेल OTP भेजें';

  @override
  String get login => 'लॉगिन';

  @override
  String get register => 'रजिस्टर';

  @override
  String get welcomeBack => 'फिर से स्वागत है!';

  @override
  String get loginSubtitle => 'अपनी अगली यात्रा बुक करने के लिए लॉगिन करें';

  @override
  String get loginWithMobile => 'मोबाइल नंबर से लॉगिन करें';

  @override
  String get otpOnPhone => 'अपने फ़ोन पर OTP पाएँ';

  @override
  String get otpOnEmail => 'अपने ईमेल पर OTP पाएँ';

  @override
  String get continueWithGoogle => 'Google से जारी रखें';

  @override
  String get quickSecureLogin => 'तेज़ और सुरक्षित लॉगिन';

  @override
  String get createAccount => 'अकाउंट बनाएँ';

  @override
  String get registerSubtitle => 'बस टिकट बुक करने के लिए रजिस्टर करें';

  @override
  String get firstName => 'पहला नाम';

  @override
  String get lastName => 'उपनाम';

  @override
  String get emailAddress => 'ईमेल पता';

  @override
  String get phoneNumber => 'फ़ोन नंबर';

  @override
  String get sendingOtp => 'OTP भेजा जा रहा है...';

  @override
  String get registerVerifyOtp => 'रजिस्टर करें और OTP सत्यापित करें';

  @override
  String get enterFirstName => 'कृपया अपना पहला नाम डालें।';

  @override
  String get enterTenDigitMobile => 'कृपया 10 अंकों का मोबाइल नंबर डालें।';

  @override
  String get or => 'या';

  @override
  String get dataSafe => 'आपका डेटा हमारे पास सुरक्षित है';

  @override
  String get neverShare => 'हम आपकी जानकारी कभी साझा नहीं करते';

  @override
  String get agreePrefix => 'जारी रखकर, आप हमारी ';

  @override
  String get and => ' और ';

  @override
  String get termsConditions => 'नियम और शर्तें';

  @override
  String get privacyPolicy => 'गोपनीयता नीति';

  @override
  String get agreeSuffix => ' से सहमत हैं।';

  @override
  String get errReachLazyBus =>
      'LazyBus से संपर्क नहीं हो सका। इंटरनेट जाँचें और फिर से कोशिश करें।';

  @override
  String newOtpSent(String target) {
    return '$target पर नया OTP भेज दिया गया है';
  }

  @override
  String get enterOtpMobile => 'अपने मोबाइल पर भेजा गया 6 अंकों का OTP डालें।';

  @override
  String get enterOtpEmail => 'अपने ईमेल पर भेजा गया 6 अंकों का OTP डालें।';

  @override
  String get otpVerification => 'OTP सत्यापन';

  @override
  String get otpSentTo => 'हमने 6 अंकों का OTP भेजा है';

  @override
  String get didntReceiveOtp => 'OTP नहीं मिला?  ';

  @override
  String resendOtpIn(String seconds) {
    return 'OTP दोबारा भेजें (${seconds}s)';
  }

  @override
  String get resendOtp => 'OTP दोबारा भेजें';

  @override
  String get pleaseWait => 'कृपया प्रतीक्षा करें…';

  @override
  String get verifyContinue => 'सत्यापित करें और जारी रखें';

  @override
  String get backToLogin => 'लॉगिन पर वापस जाएँ';

  @override
  String helloName(String name) {
    return 'नमस्ते, $name 👋';
  }

  @override
  String get homeSubtitle => 'बस टिकट बुक करें और पूरे भारत में सफ़र करें';

  @override
  String get bookBusTickets => 'बस टिकट बुक करें';

  @override
  String get from => 'कहाँ से';

  @override
  String get to => 'कहाँ तक';

  @override
  String get journeyDate => 'यात्रा की तारीख';

  @override
  String get searchBuses => 'बसें खोजें';

  @override
  String get helpSupport => 'मदद और सहायता';

  @override
  String get referEarn => 'रेफ़र करें और कमाएँ';

  @override
  String get flatPrefix => 'फ़्लैट ';

  @override
  String get useCode => 'कोड लगाएँ: ';

  @override
  String get popularRoutes => 'लोकप्रिय रूट';

  @override
  String get viewAll => 'सभी देखें';

  @override
  String fareOnwards(String fare) {
    return '$fare से शुरू';
  }

  @override
  String get trendingOffers => 'ट्रेंडिंग ऑफ़र';

  @override
  String get newUserOffer => 'नए यूज़र के लिए ऑफ़र';

  @override
  String get newUserOfferDesc => 'पहली बुकिंग पर ₹200 तक की छूट पाएँ';

  @override
  String get filterAll => 'सभी फ़िल्टर';

  @override
  String get filterSortBy => 'क्रम से लगाएँ';

  @override
  String get filterBusType => 'बस का प्रकार';

  @override
  String get filterSeatType => 'सीट का प्रकार';

  @override
  String get amenities => 'सुविधाएँ';

  @override
  String get filterPriceRange => 'कीमत सीमा';

  @override
  String get filterPriceRangePerSeat => 'कीमत सीमा (प्रति सीट)';

  @override
  String get filterRatings => 'रेटिंग';

  @override
  String get filterDepartureTime => 'रवानगी का समय';

  @override
  String get filterBusSeatType => 'बस और सीट का प्रकार';

  @override
  String get sortPriceLowHigh => 'कीमत: कम से ज़्यादा';

  @override
  String get sortPriceHighLow => 'कीमत: ज़्यादा से कम';

  @override
  String get sortDepartureEarly => 'रवानगी: जल्दी';

  @override
  String get sortRatingsHighLow => 'रेटिंग: ज़्यादा से कम';

  @override
  String get busAc => 'AC';

  @override
  String get busNonAc => 'नॉन-AC';

  @override
  String get busSleeper => 'स्लीपर';

  @override
  String get busSeater => 'सीटर';

  @override
  String get amenityWifi => 'Wi-Fi';

  @override
  String get amenityCharging => 'चार्जिंग';

  @override
  String get amenityTv => 'TV';

  @override
  String get amenityWaterBottle => 'पानी की बोतल';

  @override
  String get amenityBlanket => 'कंबल';

  @override
  String get slotBefore6am => 'सुबह 6 से पहले';

  @override
  String get slot6amTo12pm => 'सुबह 6 - दोपहर 12';

  @override
  String get slot12pmTo6pm => 'दोपहर 12 - शाम 6';

  @override
  String get slotAfter6pm => 'शाम 6 के बाद';

  @override
  String get filtersSort => 'फ़िल्टर और क्रम';

  @override
  String get filtersSubtitle =>
      'सबसे अच्छी बस पाने के लिए अपनी खोज को बेहतर बनाएँ';

  @override
  String get clearAll => 'सब हटाएँ';

  @override
  String get applyFilters => 'फ़िल्टर लगाएँ';

  @override
  String get errLoadBuses => 'बसें लोड नहीं हो सकीं। कृपया फिर से कोशिश करें।';

  @override
  String get availableBuses => 'उपलब्ध बसें';

  @override
  String passengersCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count यात्री',
    );
    return '$_temp0';
  }

  @override
  String get sortChip => 'क्रम ↑↓';

  @override
  String get filters => 'फ़िल्टर';

  @override
  String get searchingBuses => 'बसें खोजी जा रही हैं…';

  @override
  String get searchFailed => 'खोज नहीं हो सकी';

  @override
  String busesFound(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count बसें मिलीं',
      one: '1 बस मिली',
    );
    return '$_temp0';
  }

  @override
  String get tryAgainCaps => 'फिर से कोशिश करें';

  @override
  String noBusesOn(String from, String to, String date) {
    return '$date को $from से $to के लिए कोई बस नहीं है';
  }

  @override
  String get changeDate => 'तारीख बदलें';

  @override
  String get tryAnotherDate => 'कोई दूसरी तारीख या रूट आज़माएँ।';

  @override
  String get noBusesMatch => 'इन फ़िल्टर से कोई बस नहीं मिली';

  @override
  String get clearFilters => 'फ़िल्टर हटाएँ';

  @override
  String get popular => 'लोकप्रिय';

  @override
  String get perSeat => 'प्रति सीट';

  @override
  String sleeperFare(String price) {
    return 'स्लीपर $price';
  }

  @override
  String seatsAvailable(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count सीटें उपलब्ध',
      one: '1 सीट उपलब्ध',
    );
    return '$_temp0';
  }

  @override
  String get fillingFast => '🔥 तेज़ी से भर रही है';

  @override
  String get selectSeats => 'सीटें चुनें';

  @override
  String get errLoadBusDetails => 'बस की जानकारी लोड नहीं हो सकी।';

  @override
  String get busDetails => 'बस की जानकारी';

  @override
  String get selectSeat => 'सीट चुनें';

  @override
  String get popularCrown => '👑 लोकप्रिय';

  @override
  String get retry => 'फिर से कोशिश करें';

  @override
  String get exteriorView => 'बाहरी दृश्य';

  @override
  String get lowerBerth => 'निचली बर्थ';

  @override
  String get morePhotos => '+6 फ़ोटो';

  @override
  String get boardingDroppingPoints => 'बोर्डिंग और ड्रॉपिंग पॉइंट';

  @override
  String boardingAt(String name) {
    return 'बोर्डिंग: $name';
  }

  @override
  String droppingAt(String name) {
    return 'ड्रॉपिंग: $name';
  }

  @override
  String pointsTapToChange(String boarding, String dropping) {
    return '$boarding बोर्डिंग · $dropping ड्रॉपिंग पॉइंट — बदलने के लिए टैप करें';
  }

  @override
  String cancellationPolicyLine(String hours, String seats) {
    return 'रवानगी से $hours घंटे पहले तक कैंसल कर सकते हैं · एक बुकिंग में अधिकतम $seats सीटें';
  }

  @override
  String get ratingsReviews => 'रेटिंग और रिव्यू';

  @override
  String get noReviewsYet =>
      'अभी कोई रिव्यू नहीं है। यात्री सफ़र के बाद इस बस को रेटिंग दे सकते हैं।';

  @override
  String reviewsCountN(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '($count रिव्यू)',
    );
    return '$_temp0';
  }

  @override
  String get searchSubtitle => 'अपनी यात्रा के लिए सबसे अच्छी बसें खोजें';

  @override
  String get passengers => 'यात्री';

  @override
  String get quickOptions => 'जल्दी चुनें';

  @override
  String get today => 'आज';

  @override
  String get tomorrow => 'कल';

  @override
  String get thisWeekend => 'इस वीकेंड';

  @override
  String get fromToDifferent => 'कहाँ से और कहाँ तक के शहर अलग होने चाहिए।';

  @override
  String get trustSafe => 'सुरक्षित\nबुकिंग';

  @override
  String get trustWideRange => 'बसों के\nकई विकल्प';

  @override
  String get trustBestPrices => 'सबसे अच्छी कीमत\nऔर ऑफ़र';

  @override
  String get pickBusFirst => 'कृपया पहले बस खोजें और चुनें।';

  @override
  String maxSeatsSelected(String max) {
    return 'अधिकतम $max सीटें चुनी जा सकती हैं';
  }

  @override
  String get selectAtLeastOneSeat => 'कृपया कम से कम 1 सीट चुनें';

  @override
  String get loginToBookSeats => 'सीट बुक करने के लिए कृपया लॉगिन करें';

  @override
  String totalFareSeats(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'कुल किराया ($count सीट)',
    );
    return '$_temp0';
  }

  @override
  String get noSeatsSelected => 'कोई सीट नहीं चुनी गई';

  @override
  String seatsList(String seats) {
    return 'सीटें: $seats';
  }

  @override
  String get holding => 'सीट रोकी जा रही है...';

  @override
  String get continueBtn => 'आगे बढ़ें';

  @override
  String get seatAvailable => 'उपलब्ध';

  @override
  String get seatSelected => 'चुनी गई';

  @override
  String get seatBooked => 'बुक हो चुकी';

  @override
  String get seatLadies => 'महिला';

  @override
  String get seatSold => 'बिक गई';

  @override
  String get knowSeatTypes => 'सीट के प्रकार जानें';

  @override
  String get seatTypeHead => 'प्रकार';

  @override
  String get seatTypeFemaleOnly => 'सिर्फ़ महिला यात्री के लिए उपलब्ध';

  @override
  String get seatTypeSoldFemale => 'महिला यात्री ने बुक की है';

  @override
  String get seatTypeFree => 'सभी यात्रियों के लिए उपलब्ध';

  @override
  String get seatTypeSold => 'पुरुष यात्री ने बुक की है';

  @override
  String get seatTypeSelected => 'आपकी चुनी हुई सीट';

  @override
  String get seatLayoutUnavailable => 'इस बस का सीट लेआउट उपलब्ध नहीं है।';

  @override
  String get front => 'आगे';

  @override
  String get errLoadStops => 'स्टॉप लोड नहीं हो सके।';

  @override
  String get boardingDropping => 'बोर्डिंग और ड्रॉपिंग';

  @override
  String get boardingDroppingSubtitle =>
      'अपने पसंदीदा बोर्डिंग और ड्रॉपिंग पॉइंट चुनें';

  @override
  String get continueToPassengerDetails => 'यात्री विवरण पर आगे बढ़ें';

  @override
  String get seats => 'सीटें';

  @override
  String adultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count वयस्क',
    );
    return '$_temp0';
  }

  @override
  String get totalFare => 'कुल किराया';

  @override
  String get selectBoardingPoint => 'बोर्डिंग पॉइंट चुनें';

  @override
  String get whereBoard => 'आप बस में कहाँ से चढ़ेंगे?';

  @override
  String get selectDroppingPoint => 'ड्रॉपिंग पॉइंट चुनें';

  @override
  String get whereGetDown => 'आप बस से कहाँ उतरेंगे?';

  @override
  String plusNDay(String days) {
    return '+$days दिन';
  }

  @override
  String errPassengerName(String n) {
    return 'यात्री $n का पूरा नाम डालें';
  }

  @override
  String errPassengerAge(String n) {
    return 'यात्री $n की सही उम्र डालें';
  }

  @override
  String get errValidMobile => 'सही 10 अंकों का मोबाइल नंबर डालें';

  @override
  String get errValidEmail => 'सही ईमेल डालें';

  @override
  String get savedTravellers => 'सेव किए गए यात्री';

  @override
  String nameMe(String name) {
    return '$name (मैं)';
  }

  @override
  String get alreadyAdded => 'पहले से जोड़ा गया';

  @override
  String genderAgeYears(String gender, String age) {
    return '$gender • $age वर्ष';
  }

  @override
  String get passengerDetails => 'यात्री विवरण';

  @override
  String get passengerDetailsSubtitle => 'यात्री और संपर्क की जानकारी डालें';

  @override
  String get fareDetails => 'किराये का विवरण';

  @override
  String get continueToPayment => 'भुगतान पर आगे बढ़ें';

  @override
  String get boarding => 'बोर्डिंग';

  @override
  String get dropping => 'ड्रॉपिंग';

  @override
  String passengerDetailsCount(String count) {
    return 'यात्री विवरण ($count)';
  }

  @override
  String passengerNSeat(String n, String seat) {
    return 'यात्री $n • सीट $seat';
  }

  @override
  String passengerN(String n) {
    return 'यात्री $n';
  }

  @override
  String get saved => 'सेव किया गया';

  @override
  String get primary => 'मुख्य';

  @override
  String get fullNameReq => 'पूरा नाम *';

  @override
  String get ageReq => 'उम्र *';

  @override
  String get genderReq => 'लिंग *';

  @override
  String get contactInformation => 'संपर्क जानकारी';

  @override
  String get mobileNumberReq => 'मोबाइल नंबर *';

  @override
  String get emailForConfirmation => 'ईमेल (बुकिंग कन्फ़र्मेशन के लिए)';

  @override
  String get bookingOptions => 'बुकिंग विकल्प';

  @override
  String get whatsappDetails => 'बुकिंग की जानकारी WhatsApp पर भेजें';

  @override
  String get gstInvoice => 'मुझे GST इनवॉइस चाहिए (बिज़नेस यात्रा)';

  @override
  String get savePassengersFuture =>
      'आगे की बुकिंग के लिए यात्रियों को सेव करें';

  @override
  String get genderMale => 'पुरुष';

  @override
  String get genderFemale => 'महिला';

  @override
  String get genderOther => 'अन्य';

  @override
  String get selectSeatsFirst => 'कृपया पहले अपनी सीटें चुनें।';

  @override
  String couponApplied(String code, String amount) {
    return '$code लग गया! आपने $amount बचाए';
  }

  @override
  String get enterCouponCode => 'कूपन कोड डालें';

  @override
  String get availableOffers => 'उपलब्ध ऑफ़र';

  @override
  String get noOffersNow => 'अभी कोई ऑफ़र उपलब्ध नहीं है।';

  @override
  String get apply => 'लगाएँ';

  @override
  String get bookingSummary => 'बुकिंग सारांश';

  @override
  String get bookingSummarySubtitle => 'अपनी बुकिंग देखें और ऑफ़र लगाएँ';

  @override
  String get totalAmount => 'कुल राशि';

  @override
  String get fareRules => 'किराया नियम';

  @override
  String get proceedToPayment => 'भुगतान करें';

  @override
  String get edit => 'बदलें';

  @override
  String get applyCouponOffer => 'कूपन / ऑफ़र लगाएँ';

  @override
  String get enterCouponHint => 'कूपन कोड डालें';

  @override
  String get remove => 'हटाएँ';

  @override
  String get viewAllOffers => 'सभी ऑफ़र देखें >';

  @override
  String seatFareCalc(String price, String count) {
    return 'सीट किराया ($price × $count)';
  }

  @override
  String get convenienceFee => 'सुविधा शुल्क';

  @override
  String offerDiscountCode(String code) {
    return 'ऑफ़र छूट ($code)';
  }

  @override
  String get totalPayableAmount => 'कुल देय राशि';

  @override
  String get freeCancellation => 'मुफ़्त कैंसलेशन';

  @override
  String cancelUpToRefund(String hours) {
    return 'रवानगी से $hours घंटे पहले तक कैंसल करें और किराया वापस पाएँ।';
  }

  @override
  String get selectSeatsAddPassengers =>
      'कृपया पहले सीटें चुनें और यात्री विवरण डालें।';

  @override
  String get selectSeatsAgain => 'सीटें फिर से चुनें';

  @override
  String get ok => 'ठीक है';

  @override
  String get paymentReceived => 'भुगतान मिल गया';

  @override
  String paymentNotConfirmed(String error, String paymentId) {
    return 'हम अभी आपकी बुकिंग कन्फ़र्म नहीं कर सके ($error)। अगर पैसे कट गए हैं, तो बुकिंग अपने-आप कन्फ़र्म हो जाएगी या पैसे वापस आ जाएँगे। मेरी बुकिंग देखें या पेमेंट ID $paymentId के साथ सहायता टीम से संपर्क करें।';
  }

  @override
  String get paymentCancelledSeats =>
      'भुगतान रद्द हो गया। आपकी सीटें कुछ मिनट तक रुकी रहेंगी – फिर से कोशिश करने के लिए भुगतान करें पर टैप करें।';

  @override
  String paymentFailedMsg(String message) {
    return 'भुगतान नहीं हो सका: $message';
  }

  @override
  String get pleaseTryAgain => 'कृपया फिर से कोशिश करें';

  @override
  String get payMethodUpiDesc =>
      'Google Pay, PhonePe, Paytm आदि से भुगतान करें';

  @override
  String get payMethodCard => 'क्रेडिट / डेबिट कार्ड';

  @override
  String get payMethodCardDesc => 'Visa, Mastercard, Rupay और अन्य';

  @override
  String get payMethodNetBanking => 'नेट बैंकिंग';

  @override
  String get payMethodNetBankingDesc => 'सभी प्रमुख बैंक उपलब्ध';

  @override
  String get payMethodWallets => 'वॉलेट';

  @override
  String get payMethodWalletsDesc => 'Paytm, Amazon Pay, Mobikwik और अन्य';

  @override
  String get payment => 'भुगतान';

  @override
  String get paymentSubtitle => 'अपनी बुकिंग सुरक्षित रूप से पूरी करें';

  @override
  String get totalPayable => 'कुल देय';

  @override
  String get securePayment => 'सुरक्षित भुगतान';

  @override
  String get pleaseWaitDots => 'कृपया प्रतीक्षा करें...';

  @override
  String payAmount(String amount) {
    return '$amount भुगतान करें';
  }

  @override
  String get viewDetails => 'विवरण देखें >';

  @override
  String get seatFare => 'सीट किराया';

  @override
  String discountCode(String code) {
    return 'छूट ($code)';
  }

  @override
  String get selectPaymentMethod => 'भुगतान का तरीका चुनें';

  @override
  String get recommended => 'सुझाया गया';

  @override
  String get securePayment100 => '100% सुरक्षित भुगतान';

  @override
  String get paymentProtected =>
      'आपका भुगतान इंडस्ट्री-स्टैंडर्ड एन्क्रिप्शन से सुरक्षित है।';

  @override
  String get goToHome => 'होम पर जाएँ';

  @override
  String get bookingConfirmedExcl => 'बुकिंग कन्फ़र्म हो गई!';

  @override
  String get ticketBookedSuccess => 'आपका बस टिकट सफलतापूर्वक बुक हो गया है।';

  @override
  String bookingIdValue(String id) {
    return 'बुकिंग ID: $id';
  }

  @override
  String get duration => 'अवधि';

  @override
  String get totalPaid => 'कुल भुगतान';

  @override
  String get eTicketGenerated => 'ई-टिकट बन गया';

  @override
  String get tapViewETicket =>
      'अपना ई-टिकट और QR पास देखने के लिए यहाँ टैप करें';

  @override
  String get downloadTicketPdf => 'टिकट डाउनलोड करें (PDF)';

  @override
  String get shareOnWhatsApp => 'WhatsApp पर शेयर करें';

  @override
  String get tripDetails => 'यात्रा विवरण';

  @override
  String get boardingPoint => 'बोर्डिंग पॉइंट';

  @override
  String get droppingPoint => 'ड्रॉपिंग पॉइंट';

  @override
  String get whatsNext => 'आगे क्या?';

  @override
  String get getTravelUpdates => 'यात्रा अपडेट पाएँ';

  @override
  String get realTimeAlerts => 'यात्रा की तुरंत जानकारी';

  @override
  String get viewETicket => 'ई-टिकट देखें';

  @override
  String get qrPassRules => 'QR पास और नियम';

  @override
  String get eTicket => 'ई-टिकट';

  @override
  String get bookingConfirmedTick => '✓ बुकिंग कन्फ़र्म';

  @override
  String get share => 'शेयर';

  @override
  String get downloadPdf => 'PDF\nडाउनलोड';

  @override
  String get addToCalendar => 'कैलेंडर में\nजोड़ें';

  @override
  String get goToMyBookings => 'मेरी बुकिंग पर जाएँ';

  @override
  String get bookingIdPnr => 'बुकिंग ID (PNR)';

  @override
  String get scanForCheckIn => 'चेक-इन के लिए स्कैन करें';

  @override
  String get paymentSuccessful => 'भुगतान सफल';

  @override
  String get bookingValidForTravel =>
      'आपकी बुकिंग कन्फ़र्म है और टिकट यात्रा के लिए मान्य है।';

  @override
  String get importantInstructions => 'ज़रूरी निर्देश';

  @override
  String get instrCarryId =>
      'यात्रा के दौरान मान्य सरकारी ID (आधार, PAN, DL आदि) साथ रखें।';

  @override
  String get instrReachEarly =>
      'रवानगी से कम से कम 15–20 मिनट पहले बोर्डिंग पॉइंट पर पहुँचें।';

  @override
  String get instrShowTicket =>
      'बोर्डिंग के समय यह ई-टिकट (प्रिंट या मोबाइल पर) बस स्टाफ़ को दिखाएँ।';

  @override
  String get instrCancellation =>
      'रवानगी से 4 घंटे पहले तक कैंसलेशन किया जा सकता है।';

  @override
  String get all => 'सभी';

  @override
  String noBookingsInTab(String tab) {
    return 'कोई $tab बुकिंग नहीं है।';
  }

  @override
  String get myBookingsSubtitle =>
      'अपने बस टिकट मैनेज करें, कैंसल करें या डाउनलोड करें';

  @override
  String get viewFullHistory => 'पूरी बुकिंग हिस्ट्री देखें';

  @override
  String get noBookingsYetLong =>
      'अभी कोई बुकिंग नहीं है। बस बुक करने के बाद आपके टिकट यहाँ दिखेंगे।';

  @override
  String get loadMore => 'और देखें';

  @override
  String get refunded => 'रिफंड हो गया';

  @override
  String get viewTicket => 'टिकट देखें';

  @override
  String get cancel => 'कैंसल करें';

  @override
  String get cancellationWindowClosed =>
      'इस यात्रा के लिए कैंसलेशन का समय निकल चुका है। कृपया सहायता टीम से संपर्क करें।';

  @override
  String get downloadPdf1 => 'PDF डाउनलोड करें';

  @override
  String get bookingHistory => 'बुकिंग हिस्ट्री';

  @override
  String get bookingHistorySubtitle => 'आपकी यात्रा और बुकिंग का पूरा रिकॉर्ड';

  @override
  String get searchHistoryHint => 'बुकिंग ID, रूट या ऑपरेटर से खोजें';

  @override
  String get filter => 'फ़िल्टर';

  @override
  String get totalBookings => 'कुल बुकिंग';

  @override
  String get allBookingHistory => 'पूरी बुकिंग हिस्ट्री';

  @override
  String get newestFirst => '↑↓ नई पहले v';

  @override
  String get oldestFirst => '↑↓ पुरानी पहले v';

  @override
  String get noBookingsYet => 'अभी कोई बुकिंग नहीं है।';

  @override
  String get noBookingsMatch => 'आपकी खोज से कोई बुकिंग नहीं मिली।';

  @override
  String seatsInline(String seats) {
    return 'सीटें: $seats   ';
  }

  @override
  String passengersInline(String count) {
    return 'यात्री: $count   ';
  }

  @override
  String get historyFooter =>
      'बुकिंग हिस्ट्री में आपकी पुरानी, आने वाली और रद्द बुकिंग भुगतान और रिफंड की जानकारी के साथ दिखती हैं।';

  @override
  String get cannotCancelOnline =>
      'यह बुकिंग अब ऑनलाइन कैंसल नहीं हो सकती। कृपया सहायता टीम से संपर्क करें।';

  @override
  String get cancelBookingQ => 'बुकिंग कैंसल करें?';

  @override
  String pnrSeatsLine(String pnr, String seats) {
    return 'PNR $pnr • सीटें $seats';
  }

  @override
  String get refundAmount => 'रिफंड राशि';

  @override
  String get refundNote =>
      'सुविधा शुल्क वापस नहीं होता। रिफंड 5–7 कामकाजी दिनों में आपके मूल भुगतान तरीके में आ जाएगा।';

  @override
  String get reasonOptional => 'कारण (वैकल्पिक)';

  @override
  String get keepBooking => 'बुकिंग रखें';

  @override
  String get cancelBooking => 'बुकिंग कैंसल करें';

  @override
  String bookingCancelledRefund(String amount) {
    return 'बुकिंग कैंसल हो गई। $amount 5–7 कामकाजी दिनों में वापस आ जाएँगे।';
  }

  @override
  String get bookingCancelled => 'बुकिंग कैंसल हो गई।';

  @override
  String get errTicketPdf => 'टिकट PDF नहीं बन सका। कृपया फिर से कोशिश करें।';

  @override
  String get errShareMenu => 'शेयर मेन्यू नहीं खुल सका।';

  @override
  String get tripTimeUnavailable =>
      'इस टिकट के लिए यात्रा का समय उपलब्ध नहीं है।';

  @override
  String get noCalendarApp => 'इस फ़ोन में कोई कैलेंडर ऐप नहीं मिला।';

  @override
  String get profileUpdated => 'प्रोफ़ाइल अपडेट हो गई';

  @override
  String get takePhoto => 'फ़ोटो लें';

  @override
  String get chooseFromGallery => 'गैलरी से चुनें';

  @override
  String get removePhoto => 'फ़ोटो हटाएँ';

  @override
  String get photoRemoved => 'प्रोफ़ाइल फ़ोटो हटा दी गई';

  @override
  String get photoUpdated => 'प्रोफ़ाइल फ़ोटो अपडेट हो गई';

  @override
  String get myProfile => 'मेरी प्रोफ़ाइल';

  @override
  String get myProfileSubtitle => 'अपना अकाउंट, बुकिंग और पसंद मैनेज करें';

  @override
  String get mobileNotAdded => 'मोबाइल नंबर नहीं जोड़ा गया';

  @override
  String get editProfile => 'प्रोफ़ाइल बदलें';

  @override
  String get personalInformation => 'व्यक्तिगत जानकारी';

  @override
  String get personalInfoProfileSub => 'अपना नाम, मोबाइल, ईमेल आदि अपडेट करें';

  @override
  String get savedPassengers => 'सेव किए गए यात्री';

  @override
  String savedTravellersCount(String count) {
    return '$count सेव किए गए यात्री';
  }

  @override
  String get manageFrequentTravellers =>
      'अक्सर साथ यात्रा करने वालों को मैनेज करें';

  @override
  String get savedAddresses => 'सेव किए गए पते';

  @override
  String savedAddressesCount(String count) {
    return '$count सेव किए गए पते';
  }

  @override
  String get manageLocations => 'अपनी बोर्डिंग और ड्रॉपिंग जगहें मैनेज करें';

  @override
  String get paymentMethods => 'भुगतान के तरीके';

  @override
  String get paymentMethodsSub => 'UPI, कार्ड, नेट बैंकिंग और वॉलेट';

  @override
  String get appSettings => 'ऐप सेटिंग्स';

  @override
  String get appSettingsSub => 'नोटिफ़िकेशन, भाषा, थीम और अन्य';

  @override
  String get helpSupportSub => 'मदद पाएँ, अनुरोध भेजें या हमसे चैट करें';

  @override
  String get termsPolicies => 'नियम और नीतियाँ';

  @override
  String get termsPoliciesSub =>
      'गोपनीयता नीति, उपयोग की शर्तें, कैंसलेशन नीति';

  @override
  String get logout => 'लॉगआउट';

  @override
  String get logoutSub => 'अपने अकाउंट से साइन आउट करें';

  @override
  String addressLimit(String limit) {
    return 'आप अधिकतम $limit पते सेव कर सकते हैं।';
  }

  @override
  String get addressSaved => 'पता सेव हो गया';

  @override
  String get addressUpdated => 'पता अपडेट हो गया';

  @override
  String defaultAddressSet(String title) {
    return '$title अब आपका डिफ़ॉल्ट पता है';
  }

  @override
  String get removeAddressQ => 'पता हटाएँ?';

  @override
  String removeAddressBody(String title, String line) {
    return '$title ($line) आपके सेव किए गए पतों से हटा दिया जाएगा।';
  }

  @override
  String get keep => 'रखें';

  @override
  String get addressRemoved => 'पता हटा दिया गया';

  @override
  String get savedAddressesSub => 'आपकी नियमित बोर्डिंग और ड्रॉपिंग जगहें';

  @override
  String get addAddress => 'पता जोड़ें';

  @override
  String get noSavedAddresses =>
      'अभी कोई पता सेव नहीं है। पास के बोर्डिंग पॉइंट जल्दी ढूँढने के लिए अपना घर, ऑफ़िस या हॉस्टल जोड़ें।';

  @override
  String get defaultBadge => 'डिफ़ॉल्ट';

  @override
  String get setAsDefault => 'डिफ़ॉल्ट बनाएँ';

  @override
  String get errAddressName => 'इस पते को एक नाम दें, जैसे हॉस्टल';

  @override
  String get errAddressLine => 'पता डालें (मकान / गली / इलाका)';

  @override
  String get errCity => 'शहर डालें';

  @override
  String get errPinCode => 'PIN कोड 6 अंकों का होना चाहिए';

  @override
  String get editAddress => 'पता बदलें';

  @override
  String get addressNameField => 'पते का नाम *  (जैसे हॉस्टल)';

  @override
  String get addressLineField => 'मकान / गली / इलाका *';

  @override
  String get landmark => 'लैंडमार्क';

  @override
  String get cityReq => 'शहर *';

  @override
  String get pinCode => 'PIN कोड';

  @override
  String get state => 'राज्य';

  @override
  String get makeDefaultAddress => 'इसे मेरा डिफ़ॉल्ट पता बनाएँ';

  @override
  String get saving => 'सेव हो रहा है...';

  @override
  String get saveAddress => 'पता सेव करें';

  @override
  String passengerLimit(String limit) {
    return 'आप अधिकतम $limit यात्री सेव कर सकते हैं।';
  }

  @override
  String get passengerSaved => 'यात्री सेव हो गया';

  @override
  String get passengerUpdated => 'यात्री अपडेट हो गया';

  @override
  String get removePassengerQ => 'यात्री हटाएँ?';

  @override
  String removePassengerBody(String name) {
    return '$name आपके सेव किए गए यात्रियों से हटा दिए जाएँगे।';
  }

  @override
  String get passengerRemoved => 'यात्री हटा दिया गया';

  @override
  String get savedPassengersSub =>
      'तेज़ बुकिंग के लिए अक्सर साथ यात्रा करने वालों को मैनेज करें';

  @override
  String get addPassenger => 'यात्री जोड़ें';

  @override
  String get noSavedPassengers =>
      'अभी कोई यात्री सेव नहीं है। साथ यात्रा करने वाले परिवार और दोस्तों को जोड़ें ताकि एक टैप में उनकी जानकारी भर जाए।';

  @override
  String get meBadge => 'मैं';

  @override
  String get errFullName => 'पूरा नाम डालें';

  @override
  String get errValidAge => 'सही उम्र डालें';

  @override
  String get editPassenger => 'यात्री बदलें';

  @override
  String get thisIsMe => 'यह मैं हूँ';

  @override
  String get savePassenger => 'यात्री सेव करें';

  @override
  String get enterYourFirstName => 'अपना पहला नाम डालें';

  @override
  String get firstNameReq => 'पहला नाम *';

  @override
  String get mobileForBookings => 'मोबाइल नंबर (बुकिंग के लिए)';

  @override
  String get email => 'ईमेल';

  @override
  String get gender => 'लिंग';

  @override
  String get dateOfBirth => 'जन्म तिथि';

  @override
  String get selectDate => 'तारीख चुनें';

  @override
  String get saveChanges => 'बदलाव सेव करें';

  @override
  String minBooking(String amount) {
    return 'न्यूनतम बुकिंग $amount';
  }

  @override
  String validTill(String date) {
    return '$date तक मान्य';
  }

  @override
  String get newUsersOnly => 'सिर्फ़ नए यूज़र के लिए';

  @override
  String get offersCoupons => 'ऑफ़र और कूपन';

  @override
  String get offersSub => 'हर बस टिकट बुकिंग पर ज़्यादा बचत करें';

  @override
  String get noOffersCheckBack =>
      'अभी कोई ऑफ़र नहीं है। नए ऑफ़र के लिए जल्द फिर देखें!';

  @override
  String codeValue(String code) {
    return 'कोड: $code';
  }

  @override
  String couponCopied(String code) {
    return 'कूपन $code कॉपी हो गया!';
  }

  @override
  String get referEarn100 => 'रेफ़र करें और ₹100 कमाएँ';

  @override
  String get inviteFriendsDesc =>
      'अपने दोस्तों को LazyBus पर बुलाएँ और उनकी पहली बुकिंग पर ₹100 कमाएँ।';

  @override
  String get inviteFriendsNow => 'अभी दोस्तों को बुलाएँ';

  @override
  String get notifTabBookings => 'बुकिंग';

  @override
  String get notifTabUpdates => 'अपडेट';

  @override
  String get yesterday => 'कल';

  @override
  String get earlier => 'पहले';

  @override
  String get notifications => 'नोटिफ़िकेशन';

  @override
  String get notificationsSub => 'बुकिंग अपडेट और प्रमोशनल ऑफ़र';

  @override
  String get noNotificationsYet =>
      'अभी कोई नोटिफ़िकेशन नहीं है। बुकिंग अपडेट और ऑफ़र यहाँ दिखेंगे।';

  @override
  String get markAllRead => 'सभी को पढ़ा हुआ मार्क करें';

  @override
  String get errLoadReferral => 'आपकी रेफ़रल जानकारी लोड नहीं हो सकी।';

  @override
  String get inviteCopied =>
      'इनवाइट मैसेज कॉपी हो गया! इसे WhatsApp, Telegram या किसी भी ऐप में पेस्ट करें।';

  @override
  String get enterFriendsCode => 'दोस्त का कोड डालें';

  @override
  String get enterReferralCode => 'रेफ़रल कोड डालें।';

  @override
  String get codeAppliedReward =>
      'कोड लग गया! आपकी पहली यात्रा के बाद आप दोनों को इनाम मिलेगा।';

  @override
  String get errApplyCode => 'कोड नहीं लग सका।';

  @override
  String get applying => 'लगाया जा रहा है…';

  @override
  String get referSub =>
      'दोस्तों को बुलाएँ, वे बुक करें और आप दोनों इनाम कमाएँ!';

  @override
  String get inviteEarnRewards => 'दोस्तों को बुलाएँ और\nइनाम कमाएँ!';

  @override
  String get get100PerFriend =>
      'पहली बस यात्रा पूरी करने वाले हर दोस्त के लिए ₹100 पाएँ।';

  @override
  String get yourReferralCode => 'आपका रेफ़रल कोड';

  @override
  String get referralCodeCopied => 'रेफ़रल कोड कॉपी हो गया!';

  @override
  String get yourEarnings => 'आपकी कमाई';

  @override
  String get shareLink => 'लिंक';

  @override
  String get shareContacts => 'संपर्क';

  @override
  String get shareMore => 'और';

  @override
  String get haveReferralCode => 'दोस्त का रेफ़रल कोड है? यहाँ डालें';

  @override
  String joinedWithCode(String name) {
    return '$name के कोड से जुड़े';
  }

  @override
  String tapToRetry(String error) {
    return '$error  फिर से कोशिश करने के लिए टैप करें।';
  }

  @override
  String get howItWorks => 'यह कैसे काम करता है?';

  @override
  String get stepInvite => '1. बुलाएँ';

  @override
  String get stepInviteDesc => 'अपना रेफ़रल कोड या लिंक शेयर करें';

  @override
  String get stepFriendBooks => '2. दोस्त बुक करे';

  @override
  String get stepFriendBooksDesc => 'दोस्त अपनी पहली बस यात्रा पूरी करे';

  @override
  String get stepEarn => '3. इनाम कमाएँ';

  @override
  String bothGetReward(String reward) {
    return 'आप दोनों को ₹$reward मिलेंगे';
  }

  @override
  String get yourReferralStats => 'आपके रेफ़रल आँकड़े';

  @override
  String get friendsInvited => 'बुलाए गए दोस्त';

  @override
  String get tripsDone => 'पूरी यात्राएँ';

  @override
  String get totalEarned => 'कुल कमाई';

  @override
  String get rewardsHistory => 'इनाम हिस्ट्री';

  @override
  String get noRewardsYet =>
      'अभी कोई इनाम नहीं है। शुरू करने के लिए किसी दोस्त को बुलाएँ!';

  @override
  String get thisDevice => 'यह डिवाइस';

  @override
  String get sessionActive => 'चालू';

  @override
  String get sessionExpired => 'समाप्त';

  @override
  String get loggedOut => 'लॉग आउट';

  @override
  String get loginActivity => 'लॉगिन गतिविधि';

  @override
  String get loginActivitySheetSub =>
      'हाल ही में आपके अकाउंट में साइन इन करने वाले डिवाइस';

  @override
  String get deviceLoggedOut => 'उस डिवाइस से लॉग आउट कर दिया गया है।';

  @override
  String get logOut => 'लॉग आउट करें';

  @override
  String loggedOutOthers(String count) {
    return '$count अन्य डिवाइस से लॉग आउट कर दिया गया।';
  }

  @override
  String get logOutAllOthers => 'बाकी सभी डिवाइस से लॉग आउट करें';

  @override
  String get fontSmall => 'छोटा';

  @override
  String get fontMedium => 'मध्यम';

  @override
  String get fontLarge => 'बड़ा';

  @override
  String get language => 'भाषा';

  @override
  String get languageSub => 'अपनी पसंद की भाषा चुनें';

  @override
  String get languageNotSaved =>
      'इस फ़ोन पर भाषा बदल गई, लेकिन आपके अकाउंट में सेव नहीं हो सकी।';

  @override
  String get fontSize => 'फ़ॉन्ट साइज़';

  @override
  String get fontPreview => 'कुछ ही टैप में अपना बस टिकट बुक करें';

  @override
  String get fontNotSaved =>
      'इस फ़ोन पर फ़ॉन्ट साइज़ बदल गया, लेकिन आपके अकाउंट में सेव नहीं हो सका।';

  @override
  String get settings => 'सेटिंग्स';

  @override
  String get settingsSub => 'अपनी ऐप सेटिंग्स मैनेज करें';

  @override
  String get account => 'अकाउंट';

  @override
  String get personalInfoSub => 'अपनी व्यक्तिगत जानकारी देखें और अपडेट करें';

  @override
  String get manageFrequentTravelers =>
      'अक्सर साथ यात्रा करने वालों को मैनेज करें';

  @override
  String get appPreferences => 'ऐप सेटिंग्स';

  @override
  String get theme => 'थीम';

  @override
  String get themeSub => 'लाइट / डार्क मोड';

  @override
  String get fontSizeSub => 'आसानी से पढ़ने के लिए टेक्स्ट का साइज़ बदलें';

  @override
  String get pushNotifications => 'पुश नोटिफ़िकेशन';

  @override
  String get pushNotificationsSub => 'बुकिंग अपडेट और ऑफ़र पाएँ';

  @override
  String get emailNotifications => 'ईमेल नोटिफ़िकेशन';

  @override
  String get emailNotificationsSub => 'बुकिंग कन्फ़र्मेशन और ऑफ़र पाएँ';

  @override
  String get smsNotifications => 'SMS नोटिफ़िकेशन';

  @override
  String get smsNotificationsSub => 'अपने मोबाइल पर ज़रूरी अलर्ट पाएँ';

  @override
  String get security => 'सुरक्षा';

  @override
  String get changePassword => 'पासवर्ड बदलें';

  @override
  String get changePasswordSub => 'अपने अकाउंट का पासवर्ड अपडेट करें';

  @override
  String get biometricLogin => 'बायोमेट्रिक लॉगिन';

  @override
  String get biometricLoginSub => 'फ़िंगरप्रिंट या फ़ेस ID इस्तेमाल करें';

  @override
  String get loginActivitySub => 'अपने हाल के लॉगिन सेशन देखें';

  @override
  String get supportLegal => 'सहायता और कानूनी';

  @override
  String get termsSub => 'हमारी उपयोग की शर्तें पढ़ें';

  @override
  String get privacySub => 'हम आपके डेटा को कैसे सुरक्षित रखते हैं';

  @override
  String aboutApp(String appName) {
    return '$appName के बारे में';
  }

  @override
  String get aboutAppSub => 'ऐप वर्ज़न और अन्य जानकारी';

  @override
  String get deleteAccount => 'अकाउंट डिलीट करें';

  @override
  String get deleteAccountSub => 'अपना अकाउंट और डेटा हमेशा के लिए हटाएँ';

  @override
  String get deleteAccountQ => 'अकाउंट डिलीट करें?';

  @override
  String get deleteAccountBody =>
      'आपकी प्रोफ़ाइल, सेव किए गए यात्री, पते और नोटिफ़िकेशन डिलीट हो जाएँगे और आप सभी डिवाइस से लॉग आउट हो जाएँगे। पुराने टिकट सिर्फ़ टैक्स और रिफंड के लिए बिना नाम के रिकॉर्ड के रूप में रखे जाते हैं। इसे वापस नहीं किया जा सकता।';

  @override
  String get typeDeleteToConfirm => 'पुष्टि के लिए DELETE टाइप करें';

  @override
  String get delete => 'डिलीट करें';

  @override
  String get accountDeleted => 'आपका अकाउंट डिलीट कर दिया गया है।';

  @override
  String get raiseRequest => 'अनुरोध भेजें';

  @override
  String get category => 'श्रेणी';

  @override
  String get subject => 'विषय';

  @override
  String get subjectHint => 'जैसे रिफंड नहीं मिला';

  @override
  String get describeProblem => 'समस्या बताएँ';

  @override
  String get describeProblemHint => 'बुकिंग नंबर, क्या हुआ, कब…';

  @override
  String get subjectMin => 'विषय कम से कम 5 अक्षरों का होना चाहिए।';

  @override
  String get describeMin => 'कृपया समस्या बताएँ (कम से कम 10 अक्षर)।';

  @override
  String requestRaised(String ticketNo) {
    return 'अनुरोध $ticketNo भेज दिया गया। हमारी टीम जल्द आपसे संपर्क करेगी।';
  }

  @override
  String get sending => 'भेजा जा रहा है…';

  @override
  String get submit => 'भेजें';

  @override
  String couldNotOpen(String what) {
    return 'इस फ़ोन पर $what नहीं खुल सका।';
  }

  @override
  String get theDialer => 'डायलर';

  @override
  String get yourEmailApp => 'ईमेल ऐप';

  @override
  String get sendFeedback => 'फ़ीडबैक भेजें';

  @override
  String get feedbackHint => 'अपना अनुभव या सुझाव बताएँ...';

  @override
  String get feedbackMin => 'कृपया थोड़ा और लिखें (कम से कम 5 अक्षर)।';

  @override
  String get thanksFeedback => 'आपके फ़ीडबैक के लिए धन्यवाद!';

  @override
  String get faqTitle => 'अक्सर पूछे जाने वाले सवाल';

  @override
  String get helpSupportHeaderSub => 'हम हर समय आपकी मदद के लिए यहाँ हैं!';

  @override
  String get howCanWeHelp => 'हम आपकी कैसे मदद कर सकते हैं?';

  @override
  String get helpCardSub =>
      'बुकिंग, भुगतान, रिफंड और अन्य चीज़ों में मदद पाएँ।';

  @override
  String get callUs => 'कॉल करें';

  @override
  String get chatWithUs => 'हमसे चैट करें';

  @override
  String get emailUs => 'ईमेल करें';

  @override
  String get liveChat => 'लाइव चैट';

  @override
  String get comingSoonShort => 'जल्द आ रहा है';

  @override
  String get faqsTitle => 'अक्सर पूछे जाने वाले सवाल (FAQs)';

  @override
  String get myRequests => 'मेरे अनुरोध';

  @override
  String get myRequestsHelpSub => 'अपने सहायता अनुरोधों के जवाब देखें';

  @override
  String get sendFeedbackSub => 'अपना अनुभव और सुझाव बताएँ';

  @override
  String get aboutUs => 'हमारे बारे में';

  @override
  String knowMoreAbout(String appName) {
    return '$appName के बारे में और जानें';
  }

  @override
  String get privacyHelpSub =>
      'हम आपका डेटा कैसे इकट्ठा, इस्तेमाल और सुरक्षित करते हैं';

  @override
  String termsHelpSub(String appName) {
    return '$appName इस्तेमाल करने के नियम और दिशानिर्देश';
  }

  @override
  String get stillNeedHelp => 'अभी भी मदद चाहिए?';

  @override
  String get stillNeedHelpSub =>
      'सहायता अनुरोध भेजें, हमारी टीम जल्द आपसे संपर्क करेगी।';

  @override
  String get myRequestsSub => 'अपने सहायता अनुरोध देखें';

  @override
  String get noRequestsYet => 'अभी कोई अनुरोध नहीं है';

  @override
  String get noRequestsSub =>
      'बुकिंग, भुगतान या रिफंड की किसी भी समस्या के लिए अनुरोध भेजें।';

  @override
  String get loadingDots => 'लोड हो रहा है…';

  @override
  String repliesCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count जवाब',
    );
    return '$_temp0';
  }

  @override
  String get writeMessageFirst => 'पहले मैसेज लिखें।';

  @override
  String raisedOn(String date) {
    return 'भेजा गया $date';
  }

  @override
  String bookingNoValue(String no) {
    return 'बुकिंग $no';
  }

  @override
  String get supportWillReply =>
      'हमारी सहायता टीम यहीं जवाब देगी। आपको नोटिफ़िकेशन भी मिलेगा।';

  @override
  String get lazyBusSupport => 'LazyBus सहायता';

  @override
  String get you => 'आप';

  @override
  String get requestClosed =>
      'यह अनुरोध बंद हो चुका है। अगर अभी भी मदद चाहिए तो नया अनुरोध भेजें।';

  @override
  String get writeReply => 'जवाब लिखें…';

  @override
  String lastUpdated(String date) {
    return 'आख़िरी अपडेट $date';
  }

  @override
  String get cancellationPolicy => 'कैंसलेशन नीति';

  @override
  String get contactUs => 'संपर्क करें';

  @override
  String staticPrivacyBody(String appName) {
    return '$appName आपकी गोपनीयता का सम्मान करता है। हम सिर्फ़ वही जानकारी लेते हैं जो बस टिकट बुक करने, बोर्डिंग अलर्ट भेजने और सुरक्षित रिफंड के लिए ज़रूरी है।\n\n• फ़ोन नंबर और ईमेल का उपयोग OTP लॉगिन और टिकट भेजने के लिए होता है।\n• भुगतान की जानकारी एन्क्रिप्टेड गेटवे से प्रोसेस होती है।\n• हम आपकी व्यक्तिगत जानकारी कभी किसी तीसरे पक्ष को नहीं बेचते या साझा करते।';
  }

  @override
  String staticTermsBody(String appName) {
    return '$appName में आपका स्वागत है।\n\n• यात्रियों को बस यात्रा के दौरान मान्य सरकारी फ़ोटो ID साथ रखना ज़रूरी है।\n• रवानगी से 15–20 मिनट पहले अपने बोर्डिंग पॉइंट पर पहुँचें।\n• जब तक बस ऑपरेटर कुछ और न बताए, रवानगी से 4 घंटे पहले तक मुफ़्त कैंसलेशन किया जा सकता है।';
  }

  @override
  String staticAboutBody(
    String appName,
    String company,
    String email,
    String phone,
  ) {
    return '$company का $appName पूरे भारत में शहरों के बीच बस यात्रा को आसान, तेज़ और भरोसेमंद बनाता है।\n\nबसें खोजें, अपनी पसंद की सीटें चुनें, सुविधाजनक बोर्डिंग और ड्रॉपिंग पॉइंट चुनें, कूपन लगाएँ और तुरंत ई-टिकट पाएँ।\n\nसहायता: $email\nफ़ोन: $phone';
  }

  @override
  String get pmCouldNotOpenTicket => 'टिकट नहीं खुल सका।';

  @override
  String get pmRefundDetails => 'रिफ़ंड का विवरण';

  @override
  String get pmPaymentDetails => 'भुगतान का विवरण';

  @override
  String get pmStatus => 'स्थिति';

  @override
  String get pmFailed => 'विफल';

  @override
  String get pmSuccessful => 'सफल';

  @override
  String get pmMethod => 'तरीका';

  @override
  String get pmDate => 'तारीख';

  @override
  String get pmTrip => 'यात्रा';

  @override
  String get pmTravelDate => 'यात्रा की तारीख';

  @override
  String get pmBooking => 'बुकिंग';

  @override
  String get pmPnr => 'PNR';

  @override
  String get pmReference => 'रेफ़रेंस';

  @override
  String get pmReferenceCopied => 'रेफ़रेंस कॉपी हो गया';

  @override
  String get pmRefundNote =>
      'रिफ़ंड 5–7 कार्य दिवसों में आपके मूल भुगतान माध्यम में पहुँच जाता है। अगर उसके बाद भी न आए, तो यह रेफ़रेंस अपने बैंक या हमारे साथ साझा करें।';

  @override
  String get pmViewTicket => 'टिकट देखें';

  @override
  String get pmRefund => 'रिफ़ंड';

  @override
  String get pmPaid => 'भुगतान';

  @override
  String pmEntryLine(String kind, String method, String date) {
    return '$method से $kind • $date';
  }

  @override
  String get pmSubtitle => 'आप कैसे भुगतान करते हैं, और आपके भुगतान व रिफ़ंड';

  @override
  String get pmPayYourWay => 'चेकआउट पर अपने तरीके से भुगतान करें';

  @override
  String get pmUpi => 'UPI';

  @override
  String get pmCards => 'कार्ड';

  @override
  String get pmNetBanking => 'नेट बैंकिंग';

  @override
  String get pmWallets => 'वॉलेट';

  @override
  String get pmSecureNote =>
      'भुगतान Razorpay द्वारा सुरक्षित रूप से होते हैं। LazyBus आपके कार्ड या UPI की जानकारी कभी सेव नहीं करता, इसलिए यहाँ हटाने के लिए कुछ भी सेव नहीं है।';

  @override
  String get pmTotalPaid => 'कुल भुगतान';

  @override
  String get pmTotalRefunded => 'कुल रिफ़ंड';

  @override
  String get pmHistory => 'भुगतान इतिहास';

  @override
  String get pmPayments => 'भुगतान';

  @override
  String get pmRefunds => 'रिफ़ंड';

  @override
  String get pmNoRefunds => 'अभी तक कोई रिफ़ंड नहीं।';

  @override
  String get pmNoPayments =>
      'अभी तक कोई भुगतान नहीं। आपके टिकट के भुगतान यहाँ दिखेंगे।';

  @override
  String get pmMethodCard => 'कार्ड';

  @override
  String get pmMethodWallet => 'वॉलेट';

  @override
  String get pmMethodCash => 'नकद';

  @override
  String get pmMethodOnline => 'ऑनलाइन';

  @override
  String pmBookingNo(String no) {
    return 'बुकिंग $no';
  }

  @override
  String get lcSubtitle => 'अपनी यात्रा के बारे में हमसे कुछ भी पूछें';

  @override
  String lcChatLine(String no, String status) {
    return 'चैट $no • $status';
  }

  @override
  String get lcGreeting =>
      'नमस्ते! 👋 यह LazyBus सपोर्ट है। बताइए हम कैसे मदद कर सकते हैं — बुकिंग, भुगतान, रिफ़ंड या आपकी यात्रा। हमारी टीम जल्द से जल्द यहीं जवाब देगी।';

  @override
  String get lcWaiting =>
      'हमारी टीम का इंतज़ार… जवाब आने पर आपको नोटिफ़िकेशन भी मिलेगा।';

  @override
  String get lcNewChat => 'नई चैट शुरू करें';

  @override
  String get lcResolved => 'हल हो गया';

  @override
  String get lcClosed => 'बंद';

  @override
  String get lcReplying => 'सपोर्ट जवाब दे रहा है';

  @override
  String get lcWaitingSupport => 'सपोर्ट का इंतज़ार';

  @override
  String get lcSupportName => 'LazyBus सपोर्ट';

  @override
  String get lcHintNew => 'नई चैट शुरू करने के लिए लिखें…';

  @override
  String get lcHint => 'मैसेज लिखें…';

  @override
  String get chatNow => 'अभी चैट करें';

  @override
  String get themeLightName => 'लाइट';

  @override
  String get themeDark => 'डार्क';

  @override
  String get themeSystem => 'फ़ोन की सेटिंग';

  @override
  String get themeSystemSub => 'फ़ोन जैसा ही, लाइट या डार्क';

  @override
  String get themeSaveFailed =>
      'थीम इस फ़ोन पर बदल गई, लेकिन आपके अकाउंट में सेव नहीं हो सकी।';

  @override
  String get errTryLater =>
      'कुछ गड़बड़ हो गई। थोड़ी देर बाद फिर से कोशिश करें।';

  @override
  String get errAdminAccount =>
      'यह LazyBus का एडमिन अकाउंट है। टिकट बुक करने के लिए कस्टमर अकाउंट से लॉगिन करें।';

  @override
  String get searchCity => 'शहर खोजें';

  @override
  String get noCityFound => 'कोई शहर नहीं मिला। दूसरा नाम लिखकर देखें।';

  @override
  String get selectCity => 'शहर चुनें';

  @override
  String get pickFromTo => 'कृपया From और To दोनों शहर चुनें।';

  @override
  String rewardPercentOf(String pct) {
    return 'पहली यात्रा का $pct%';
  }

  @override
  String rewardUpTo(String max) {
    return ' (अधिकतम ₹$max)';
  }

  @override
  String referGetPerFriend(String reward) {
    return 'हर उस दोस्त के लिए $reward पाएँ जो अपनी पहली बस यात्रा पूरी करे।';
  }

  @override
  String referFriendGets(String reward) {
    return 'आपके दोस्त को पहली यात्रा के बाद $reward मिलेंगे।';
  }

  @override
  String youGetReward(String reward) {
    return 'आपको $reward';
  }

  @override
  String referEarnReward(String reward) {
    return 'रेफ़र करें और $reward कमाएँ';
  }

  @override
  String inviteFriendsDescReward(String reward) {
    return 'दोस्तों को LazyBus पर बुलाएँ और उनकी पहली यात्रा पर $reward कमाएँ।';
  }

  @override
  String get referPaused =>
      'रेफ़र एंड अर्न अभी बंद है। जो रिवॉर्ड पहले से तय हैं, वो मिलते रहेंगे।';

  @override
  String get referTerms => 'नियम और शर्तें';

  @override
  String referMinTrip(String amount) {
    return 'पहली यात्रा कम से कम ₹$amount की होनी चाहिए।';
  }

  @override
  String get pressBackToExit => 'बाहर निकलने के लिए फिर से बैक दबाएँ';

  @override
  String get loginToBook => 'टिकट बुक करने के लिए पहले लॉगिन करें।';

  @override
  String get loginToContinue => 'आगे बढ़ने के लिए पहले लॉगिन करें।';

  @override
  String get loginToSeeBookings => 'अपनी बुकिंग देखने के लिए पहले लॉगिन करें।';

  @override
  String get loginToSeeProfile =>
      'अपनी प्रोफ़ाइल देखने के लिए पहले लॉगिन करें।';

  @override
  String get loginMethodsTitle => 'आगे बढ़ने का तरीका चुनें';

  @override
  String get loginSkipHint => 'आप बिना लॉगिन किए भी बसें देख सकते हैं।';

  @override
  String get useMyLocation => 'मेरी मौजूदा लोकेशन लें';

  @override
  String get useMyLocationSub => 'पता अपने आप भर जाएगा';

  @override
  String get locating => 'आपकी लोकेशन ढूँढ रहे हैं…';

  @override
  String get locationOff =>
      'कृपया लोकेशन (GPS) चालू करें और फिर से कोशिश करें।';

  @override
  String get locationDenied =>
      'पता भरने के लिए लोकेशन की अनुमति चाहिए। आप इसे खुद भी लिख सकते हैं।';

  @override
  String get locationBlocked =>
      'LazyBus के लिए लोकेशन बंद है। फ़ोन की सेटिंग में अनुमति दें।';

  @override
  String get locationFilled =>
      'आपकी लोकेशन से पता भर दिया गया है। एक बार जाँच लें।';

  @override
  String get locationFailed => 'आपका पता नहीं मिल सका। कृपया खुद लिखें।';

  @override
  String get openPhoneSettings => 'सेटिंग';

  @override
  String get logoutConfirmTitle => 'लॉग आउट करें?';

  @override
  String get logoutConfirmBody => 'क्या आप सच में लॉग आउट करना चाहते हैं?';

  @override
  String get yesLogout => 'हाँ, लॉग आउट';

  @override
  String get moreSection => 'और';

  @override
  String get requestCancelQ => 'कैंसिल करने का अनुरोध भेजें?';

  @override
  String get cancelRequestNote =>
      'हमारी टीम आपका अनुरोध देखेगी। मंज़ूर होते ही टिकट कैंसिल होगा और रिफंड 5–7 कामकाजी दिनों में आपके मूल भुगतान माध्यम में जाएगा। सुविधा शुल्क वापस नहीं होता।';

  @override
  String get refundIfApproved => 'मंज़ूरी पर रिफंड';

  @override
  String get sendRequest => 'अनुरोध भेजें';

  @override
  String get cancelRequestSent =>
      'कैंसिल अनुरोध भेज दिया गया। मंज़ूर होते ही हम आपको बताएँगे।';

  @override
  String get cancelPending => 'कैंसिल का अनुरोध भेजा गया';

  @override
  String get cancelPendingSub =>
      'मंज़ूरी का इंतज़ार है। आपका टिकट अभी मान्य है।';

  @override
  String get cancelRejectedTitle => 'कैंसिल मंज़ूर नहीं हुआ';

  @override
  String get cancelRejectedSub => 'आपका टिकट अभी भी कन्फ़र्म है।';

  @override
  String get withdrawRequest => 'वापस लें';

  @override
  String get withdrawRequestQ =>
      'कैंसिल अनुरोध वापस लें? आपका टिकट कन्फ़र्म रहेगा।';

  @override
  String get requestWithdrawn =>
      'अनुरोध वापस ले लिया। आपका टिकट कन्फ़र्म रहेगा।';

  @override
  String get cancelRequestedBtn => 'अनुरोध भेजा';

  @override
  String get districtWord => 'ज़िला';

  @override
  String get recommendedForYou => 'आपके लिए सुझाव';

  @override
  String busesNearPlace(String place) {
    return '$place के पास की बसें';
  }

  @override
  String boardAt(String stop) {
    return '$stop से बैठें';
  }

  @override
  String get addAddressForBuses => 'अपने पास की बसें देखें';

  @override
  String get addAddressForBusesSub =>
      'अपना पता जोड़ें, हम आपके इलाके के रूट दिखाएँगे।';

  @override
  String get inviteLinkCopied =>
      'Play Store लिंक के साथ आमंत्रण संदेश कॉपी हो गया।';

  @override
  String appNotInstalled(String app) {
    return '$app इंस्टॉल नहीं है। आमंत्रण संदेश कॉपी हो गया, कहीं भी पेस्ट करें।';
  }

  @override
  String busRunningLate(String minutes) {
    return 'बस लगभग $minutes मिनट लेट है';
  }

  @override
  String get tripHelp => 'यात्रा सहायता';

  @override
  String get openMap => 'मैप खोलें';

  @override
  String get callPickup => 'पिकअप को कॉल करें';

  @override
  String get driverRole => 'ड्राइवर';

  @override
  String get conductorRole => 'कंडक्टर';

  @override
  String get callAction => 'कॉल';

  @override
  String nextAvailableOn(String date) {
    return 'अगली बस $date को';
  }

  @override
  String noBusTryDate(String date) {
    return 'इस तारीख को बस नहीं है। $date देखें';
  }

  @override
  String get cancelWhoQ => 'किन यात्रियों का टिकट कैंसिल करना है?';

  @override
  String cancelledRefundOnWay(String amount) {
    return 'कैंसिल हो गया। $amount का रिफंड भेज दिया गया है।';
  }

  @override
  String arrivesLeaves(String arrive, String leave) {
    return '$arrive पहुँचेगी • $leave चलेगी';
  }

  @override
  String get loginOrSignUp => 'लॉगिन या साइन अप';

  @override
  String get loginOrSignUpSub =>
      'LazyBus पर नए हैं? पहली बार लॉगिन करते ही आपका अकाउंट बन जाएगा।';

  @override
  String get continueWithEmail => 'ईमेल से जारी रखें';

  @override
  String get completeProfileTitle => 'बस एक कदम और!';

  @override
  String get completeProfileSub =>
      'अपना नाम और मोबाइल नंबर डालें। ये आपके टिकट पर छपेंगे।';

  @override
  String get mobileNumber => 'मोबाइल नंबर';

  @override
  String get verifiedTag => 'सत्यापित';

  @override
  String get saveContinue => 'सेव करें और आगे बढ़ें';

  @override
  String get useAnotherAccount => 'दूसरे अकाउंट से लॉगिन करें';
}
