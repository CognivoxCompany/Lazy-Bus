# Customer app API (by Flutter feature)

Base URL: `https://<backend>/api` (dev: `http://10.0.2.2:5000/api` on the Android emulator).
Every response is `{ success, message, data }`. Errors: `{ success: false, message, details? }`.
Logged-in calls send `Authorization: Bearer <token>` (token from login).

Status: ✅ ready · 🕓 coming in a later part

## auth (`lib/customer/features/auth`)
| Screen | API | |
|---|---|---|
| Login → email | `POST /auth/email-otp/send` `{ email }` → `{ resendAfterSeconds }` | ✅ |
| OTP (email) | `POST /auth/email-otp/verify` `{ email, otp }` → `{ user, token }` (201 = new account) | ✅ |
| Register tab | same verify call plus `{ firstName, lastName, phone }`. Used only for a new account / empty name. `phone` is saved as `contactPhone` (not verified, not used for login) | ✅ |
| Google | `POST /auth/firebase` `{ idToken }` (needs Firebase Android setup in the app) | ✅ |
| Mobile OTP | `POST /auth/firebase` with a phone-auth idToken (needs Firebase Blaze plan) | 🕓 |
| Forgot password | not needed: login is by OTP, there are no passwords | — |
| Splash (restore session) | `GET /auth/me` → `{ user }`; 401 = go to login | ✅ |
| Logout | `POST /auth/logout` | ✅ |

## home (`features/home`)
| `GET /public/home` → `{ settings, cities: { from, to, pairs }, popularRoutes, banners, offerBanners, offers }` | ✅ |
|---|---|

## search (`features/search`)
| Screen | API | |
|---|---|---|
| Search Buses (city picker) | `GET /public/cities` → `{ from, to, pairs }` | ✅ |
| Available Buses + Filter sheet | `GET /public/trips?from=&to=&date=YYYY-MM-DD` + optional `ac=ac,non_ac` `seat=sleeper,seater` `departure=early,morning,afternoon,night` `amenities=Wi-Fi,Charging,...` `minPrice` `maxPrice` `minRating` `sort=price_asc|price_desc|departure|departure_late|rating|seats` → `{ items, total, facets, pricing }` | ✅ |
| Bus Details | `GET /public/trips/:scheduleId?date=` → bus, `points.boarding/dropping` (with time), `policies`, `ratings` | ✅ (ratings 🕓) |

## booking (`features/booking`)
| Screen | API | |
|---|---|---|
| Seat Selection | `GET /public/trips/:scheduleId/seats?date=` (send token to see your own held seats as `mine`) → `decks[{ name: lower/upper, rows, cols, aisleAfter, seats[{ seatNo, row, col, kind, status, ladies, price }] }]` | ✅ |
| Seat Selection → Continue | `POST /customer/seat-holds` `{ scheduleId, travelDate, seats }` → held 10 min; `GET` / `DELETE /customer/seat-holds?scheduleId=&travelDate=` | ✅ |
| Boarding & Dropping | points come from Bus Details | ✅ |
| Booking Summary (fare + coupon) | `POST /customer/bookings/quote` `{ scheduleId, travelDate, seats, couponCode?, paymentMethod? }` → `{ fare, coupon }` | ✅ |
| Passenger Details → Proceed to Payment | `POST /customer/checkouts` `{ scheduleId, travelDate, passengers[{ name, age, gender, seatNo }], contact{ name?, phone, email? }, boardingPoint?, droppingPoint?, couponCode?, paymentMethod: upi/card/netbanking/wallet, whatsappUpdates?, gstInvoice?, gstDetails{ gstin, businessName }? }` → `{ checkout, payment }`. Needs your seat hold on exactly these seats. Seats stay reserved for 15 minutes. `payment` = options for Razorpay Checkout (`keyId, orderId, amount, currency, name, description, prefill`). 503 = online payment not available yet | ✅ |
| Payment → Razorpay success | `POST /customer/checkouts/:id/verify-payment` `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }` → `{ booking }` (same id as the checkout). Safe to call twice | ✅ |
| Payment → back / cancel | `POST /customer/checkouts/:id/abandon` (seats + coupon released) · `GET /customer/checkouts/:id` (status: pending/paid/expired/abandoned/refund_due) | ✅ |
| Booking Success / E-Ticket | `GET /customer/bookings/:id` → trip, boarding/dropping with time, passengers, fare, `ticket{ qrData, instructions }`, `actions{ canCancel, refundIfCancelledNow }`. Confirmation email goes to the contact email | ✅ |

## bookings (`features/bookings`)
| Screen | API | |
|---|---|---|
| My Bookings tabs / Booking History | `GET /customer/bookings?view=all\|upcoming\|completed\|cancelled&search=&sort=newest\|oldest\|travel\|travel_desc&page=&limit=` → `{ items, counts, totalSpent }`; each card has `canCancel` | ✅ |
| Cancel ticket | `POST /customer/bookings/:id/cancel` `{ reason? }` → `{ booking, refundAmount }`. Only before the cut-off; online payments are refunded to the original method | ✅ |

## offers (`features/offers`)
| `GET /public/offers` → live coupons `{ code, title, description, offerText, discountType, discountValue, maxDiscount, minBookingAmount, validTo, newUsersOnly, routes }` | ✅ |
|---|---|

## profile / settings (`features/profile`, `features/settings`)
| Screen | API | |
|---|---|---|
| Profile header + stat tiles | `GET /customer/profile/summary` → `{ user, preferences, bookings{ all, upcoming, completed, cancelled, totalSpent }, savedPassengers, savedAddresses, unreadNotifications, memberSince }` | ✅ |
| Personal Information | `GET /customer/profile`, `PATCH /customer/profile` `{ firstName?, lastName?, contactPhone?, gender?: male\|female\|other, dateOfBirth?: YYYY-MM-DD }` (send `""` to clear). `contactPhone` is not verified; it pre-fills bookings | ✅ |
| Saved Passengers | `GET /customer/passengers`, `POST` `{ name, age, gender, isSelf? }`, `PATCH /customer/passengers/:id`, `DELETE …/:id`. Max 20; one `isSelf` ("Me"), listed first | ✅ |
| Saved Addresses | `GET /customer/addresses`, `POST` `{ label?: home\|work\|other, name?, line1, landmark?, city, state?, pincode?, isDefault? }`, `PATCH …/:id`, `DELETE …/:id`. Max 10; the first is the default, deleting the default promotes the next | ✅ |
| App Preferences + Notifications switches | `GET /customer/preferences`, `PATCH /customer/preferences` `{ language?: en\|hi, theme?: light\|dark\|system, fontSize?: small\|medium\|large, notifications?: { push?, email?, sms? } }` | ✅ |
| Login Activity | `GET /customer/sessions` → last 20 logins `{ device, provider, ip, loggedInAt, status: active\|logged_out\|expired, current }`; `DELETE /customer/sessions/:id` (another device), `POST /customer/sessions/revoke-others` | ✅ |
| Payment Methods, Change Password, Biometric | Not needed: Razorpay keeps payment methods; login is OTP/Google; biometric is on the phone only | — |

## notifications (`features/notifications`)
| Screen | API | |
|---|---|---|
| Tabs All / Bookings / Offers / Updates | `GET /customer/notifications?tab=all\|booking\|offer\|update&unread=true&page=&limit=` → `{ items[{ _id, tab, type, title, message, bookingId, createdAt, read }], counts{ all, booking, offer, update }, unread }`. Last 60 days: own booking messages (confirmed / cancelled / rescheduled), admin broadcasts to everyone, and route broadcasts for routes the customer booked. Group into Today / Yesterday / Earlier on the phone from `createdAt` | ✅ |
| Mark all as read | `POST /customer/notifications/read` `{ all: true }` or `{ ids: [...] }` | ✅ |
## support (`features/support`)
| FAQs / About / Terms / Privacy | `GET /content/public` (faqs), `GET /content/pages/:slug` (about, terms, privacy, cancellation-policy, contact) | ✅ |
|---|---|---|
| Send Feedback | `POST /customer/feedback` `{ message, appRating?: 1-5, category? }` | ✅ |
| Raise Request | `POST /customer/support-requests` `{ category: booking\|payment\|refund\|cancellation\|bus_service\|account\|app\|other, subject, message, bookingId? }` → ticket `SR-XXXXXX`. Max 5 open at a time | ✅ |
| My requests + conversation | `GET /customer/support-requests?status=`, `GET …/:id`, `POST …/:id/reply` `{ message }` (a resolved request opens again; closed stays closed). Support replies arrive as notifications (Updates tab) | ✅ |

## ratings & reviews (`features/search` Bus Details, `features/bookings`)
| Screen | API | |
|---|---|---|
| Rate a completed trip | `GET /customer/bookings/:id/rating` → `{ rating, canRate, rateUntil }`; `POST /customer/bookings/:id/rating` `{ rating: 1-5, comment?, tags?: on_time\|clean_bus\|comfortable_seats\|polite_staff\|safe_driving\|good_ac\|late\|dirty\|rude_staff\|rash_driving }`. Allowed from arrival until 30 days after; posting again updates it. My Bookings cards carry `myRating` and `canRate` | ✅ |
| Search cards / Bus Details | `rating`, `ratingCount` on every card (per bus); Bus Details `ratings{ average, count, breakdown, percent, reviews[5] }` | ✅ |
| View all reviews | `GET /public/trips/:scheduleId/reviews?stars=&page=&limit=` | ✅ |

## referral (`features/referral`)
| Screen | API | |
|---|---|---|
| Refer & Earn | `GET /customer/referral` → `{ code, link, shareText, rewardPerReferral, stats{ invited, completed, totalEarned, pending }, history[{ title, subtitle, amount, status, date }], referredBy, canApplyCode, applyBlockedReason }` | ✅ |
| Enter a friend's code | `POST /customer/referral/apply` `{ code }`. Once, within 30 days of signing up and before the first completed trip. Both get ₹100 when the friend's first trip is completed (earnings shown; spending them comes with the wallet) | ✅ |

## admin (Part E)
`GET /admin/support?kind=request|feedback&status=&category=&search=`, `GET /admin/support/:id`, `POST /admin/support/:id/reply` `{ message, status? }`, `PATCH /admin/support/:id` `{ status }`; `GET /admin/ratings?status=&stars=&search=`, `PATCH /admin/ratings/:id` `{ status: published|hidden }`. Admin panel screens for these come next.
