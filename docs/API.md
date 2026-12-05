# The Saffron Table — API Contract (source of truth)

Base URL: `/api` (dev proxy: client → `http://localhost:5050`).
Auth: `Authorization: Bearer <jwt>` header. JWT payload: `{ id, role }`.
Uploads served from `/uploads/<filename>`.

## Response envelope (ALL endpoints)

```jsonc
// success
{ "success": true, "message": "optional text", "data": <any>, "meta": { "page": 1, "pages": 3, "total": 42 } }
// error (thrown ApiError -> error middleware)
{ "success": false, "message": "Human readable", "errors": { "field": "msg" } }
```
Lists return `data: [...]` + optional `meta`. Single resources return the object in `data`.
Status codes: 400 validation, 401 unauth, 403 forbidden, 404 not found, 409 conflict, 429 rate-limited, 500 server.

## Roles: `customer` | `admin`. (auth) = any logged-in user. (admin) = role admin.

---

## 1. AUTH  `/api/auth`
| Method | Path | Body / Notes |
|---|---|---|
| POST | `/register` | `{name,email,password,phone?}` → `{user, token}` (+ `devToken` when SMTP unset & not prod) |
| POST | `/login` | `{email,password}` → `{user, token}` |
| GET | `/me` | (auth) → user |
| PUT | `/profile` | (auth) `{name,phone?}` → updated user |
| PUT | `/password` | (auth) `{currentPassword,newPassword}` |
| POST | `/forgot-password` | `{email}` → `{devToken?}`; emails reset link |
| POST | `/reset-password` | `{token,password}` |
| GET | `/verify-email/:token` | → `{verified:true}` |
| POST | `/resend-verification` | (auth) |

**User shape:** `{_id,name,email,phone,role,avatar,emailVerified,addresses:[{_id,label,line1,line2,city,state,zip,phone?,isDefault}],loyaltyPoints,preferences:{vegOnly,spicePreference,language},createdAt}` — never includes password/tokens.

## 2. FOODS `/api/foods`
- `GET /` public list. Query: `search, category(slug), cuisine, veg('true'|'false'), minPrice, maxPrice, minRating, bestseller('true'), available('true'), featured, chefSpecial, tags, sort(popularity|price_asc|price_desc|rating|newest|name), page, limit(default 12)` → `data: FoodItem[]`, `meta`.
- `GET /suggestions?q=` → up to 8 `{_id,name,price,image,category}`.
- `GET /:id` → item. `GET /slug/:slug` → item.
- POST `/` PUT `/:id` DELETE `/:id` (admin).
- `GET /related/:id` → 4 similar (same category, else featured).

**FoodItem:** `{_id,name,slug,description,price,discountedPrice?,category:{_id,name,slug}|id,cuisine,image,images[],isVeg,isBestseller,isSpicy,isAvailable,featured,chefSpecial,seasonal,rating,numReviews,popularity,tags[],preparationTime,customizations:[{name,options:[{label,price}]}],addOns:[{name,price}],createdAt}`

## 3. CATEGORIES `/api/categories`
`GET /` (public active, sorted) · POST/PUT/DELETE (admin). **Category:** `{_id,name,slug,image,description,order,active,icon}`

## 4. CART `/api/cart` (auth, server-side, persistent)
- `GET /` → `{items,subtotal,count}` where item = `{_id,food,name,image,price(unit incl. customizations+addons),qty,customizations:[{group,label,price}],addOns:[{name,price}],instructions,isVeg,available}`
- `POST /items` `{foodId,qty,customizations,addOns,instructions}` (merges identical config)
- `PUT /items/:itemId` `{qty}` · `DELETE /items/:itemId` · `DELETE /` (clear)
- Pricing always recalculated server-side from DB.

## 5. COUPONS `/api/coupons`
- `POST /validate` (auth) `{code, subtotal}` → `{coupon, discount, message}`
- `GET /available` (auth) → coupons eligible for this user
- Admin: `GET /` `POST /` `PUT /:id` `DELETE /:id`
**Coupon:** `{_id,code,title,description,type:'percent'|'flat'|'free_item'|'free_addon',value,minOrder,maxDiscount,expiry,usageLimit,usedCount,perUserLimit,appliesTo:'all'|'first_order',active}`

## 6. ORDERS `/api/orders`
- `POST /quote` `{items:[{foodId,qty,customizations,addOns}], couponCode?, orderType}` → `{pricing:{subtotal,discount,gst,serviceCharge,deliveryFee,total}, coupon?}` (server-priced; works without auth)
- `POST /` (auth) `{customer:{name,phone,email}, orderType:'delivery'|'pickup'|'dinein', items, address?, pickupTime?, scheduledAt?, couponCode?, paymentMethod:'razorpay'|'upi'|'card'|'netbanking'|'cash', instructions?, tableNumber?, guests?}` → `{order, payment?:{razorpayOrderId?,amount,currency,key?,demo?}}`. Status `placed`, payment `pending` (cash → `cod_pending`).
- `GET /mine?status=&page=` · `GET /:id` (owner or admin)
- `POST /:id/cancel` `{reason}` — allowed while `placed|confirmed` and `paymentStatus!=='paid'` for cash, or refundable when paid (refund flagged for admin).
- `POST /:id/reorder` (auth) → adds available items to cart → cart
- `GET /:id/invoice` → **HTML document** (printable invoice; open in new tab).
- `GET /:id/can-review` → `{canReview:bool}`

**Order:** `{_id,orderNumber,user,customer,orderType,status,paymentStatus,paymentMethod,items:[{food,name,image,price,qty,customizations,addOns,instructions,lineTotal}],address?,pickupTime?,scheduledAt?,tableNumber?,guests?,instructions,coupon:{code,discount}|null,pricing:{subtotal,discount,gst,serviceCharge,deliveryFee,total},timeline:[{status,at}],cancellation?,invoiceNumber,createdAt}`
**status enum:** `placed,confirmed,preparing,ready,out_for_delivery,delivered,cancelled,rejected`
**paymentStatus:** `pending,cod_pending,paid,failed,refunded`

## 7. PAYMENTS `/api/payments`
- `POST /order` (auth) `{orderId}` → creates Razorpay order (`{key,razorpayOrderId,amount,currency}`) or **demo mode** `{demo:true,razorpayOrderId:order_<id>,amount,currency,key:'demo'}`
- `POST /verify` (auth) `{orderId,razorpayOrderId,razorpayPaymentId,signature?,method?,demoAccepted?}` — HMAC-SHA256 verify with `RAZORPAY_KEY_SECRET` (demo: HMAC with `JWT_SECRET`), marks order `paid`, creates Payment + Notification + loyalty points.
- `GET /mine` (auth) → payment history
- Admin: `GET /api/admin/payments`, `POST /api/admin/payments/:id/refund` `{amount,reason}`

**Payment:** `{_id,user,order,razorpayOrderId,razorpayPaymentId,signature,amount,currency,method,status:'created'|'captured'|'failed'|'refunded',refund:{amount,reason,status,at},createdAt}`

## 8. RESERVATIONS `/api/reservations`
- `GET /slots?date=YYYY-MM-DD&guests=n` → `{slots:[{time,available}], tables:[{_id,tableNumber,capacity,zone,available}]}`
- `POST /` (auth) `{date,time,guests,seatingType:'indoor'|'outdoor'|'private',tableId?,occasion,customer:{name,phone,email},specialRequests?,seatingPreference?,payAdvance?:bool}` → **409 on conflict** (server-side availability check on date+time+table/status) → reservation `status:'confirmed'|'pending'`
- `GET /mine` · `PATCH /:id` (reschedule, owner, ≥3h before) · `DELETE /:id` (cancel → status `cancelled`, policy message)
- Admin: `GET /api/admin/reservations?status=&date=&search=&page=` · `PATCH /api/admin/reservations/:id` `{status,tableId?,notes?}` · `GET /api/admin/reservations/calendar?month=YYYY-MM` → grouped by date · Tables CRUD `/api/admin/tables` · Slots CRUD `/api/admin/slots`

**Reservation:** `{_id,user,date,time,guests,seatingType,table,tableNumber,occasion,status,specialRequests,seatingPreference,customer,advanceAmount,paymentStatus,notes,createdAt}`
**status:** `pending,confirmed,rejected,cancelled,completed`

## 9. EVENTS `/api/events`
- `GET /types` → `[{type,name,description,image,capacityFrom}]` (13 types)
- `GET /packages?type=&active=true` · `GET /packages/:id`
- `POST /bookings` **multipart/form-data** (public): `name,email,phone,eventType,eventDate,eventTime,guests,budget,packageId,foodPreference,decoration,theme,cake,specialRequests,contactPreference,advancePayment` + file `referenceImage` → `{booking}` status `pending`
- `GET /bookings/mine` (auth)
- Admin: `GET /api/admin/event-bookings?status=&page=` · `PATCH /api/admin/event-bookings/:id` `{status,notes?,paymentStatus?}` · EventPackage CRUD `/api/admin/event-packages`

**EventPackage:** `{_id,name,slug,type,image,price,guests,description,inclusions:{food[],drinks[],decoration[],services[]},features[],customizationOptions[],terms[],active,popular,order}`
**EventBooking:** `{_id,user?,name,email,phone,eventType,eventDate,eventTime,guests,budget,package,packageSnapshot:{name,price},foodPreference,decoration,theme,cake,specialRequests,referenceImage,contactPreference,advanceAmount,paymentStatus,status:'pending'|'confirmed'|'rejected'|'cancelled',notes,createdAt}`

## 10. REVIEWS `/api/reviews`
- `POST /` (auth) `{type:'food'|'restaurant'|'event', foodId?, orderId?, rating, comment, images?[]}` — food review requires delivered order containing that food (validated server-side; restaurant review any delivered/completed order or explicit `allowWithoutOrder:true` for demo)
- `GET /?type=&foodId=&sort=newest|highest|lowest|helpful&page=` → `data` with `user` hydrated `{name,avatar}`
- `GET /food/:foodId` → `{average,count,distribution:{1..5}}`
- `POST /:id/report` (auth) `{reason}`
- Admin: `GET /api/admin/reviews?status=` · `PATCH /api/admin/reviews/:id` `{status,reply?}` · `DELETE /api/admin/reviews/:id`

## 11. CONTENT `/api/content` (public unless noted)
`GET /faqs` · `GET /testimonials?featured=true` · `GET /gallery?category=&page=&limit=` · `GET /banners` · `GET /settings` (restaurant info, hours, socials, fees) · `POST /contact` `{name,email,phone?,subject,message}` (rate-limited) · `POST /newsletter` `{email}` (rate-limited, idempotent)
Admin CRUD: `/api/admin/faqs|testimonials|gallery|banners|settings` + `GET/DELETE /api/admin/messages` + `GET /api/admin/newsletter`.

**Setting (singleton):** `{restaurantName,tagline,phone,email,whatsapp, address:{line1,line2,city,state,zip}, geo:{lat,lng}, mapEmbedUrl, openingHours:[{day,open,closed,closed?}], social:{instagram,facebook,twitter,youtube}, gstRate,serviceChargeRate,deliveryFee,reservationAdvance,about,vision,mission}`

## 12. NOTIFICATIONS `/api/notifications` (auth)
`GET /?unreadOnly=&page=` · `PATCH /:id/read` · `POST /read-all` · Admin `POST /api/admin/notifications/broadcast` `{title,message,type,link?}`
**Notification:** `{_id,user,title,message,type:'order'|'payment'|'reservation'|'event'|'promo'|'system',read,link?,createdAt}`

## 13. USERS `/api/users` (auth)
- `GET /addresses` · `POST /addresses` · `PUT /addresses/:id` · `DELETE /addresses/:id` (sets isDefault sensibly)
- `POST /favorites/:foodId` (toggle) · `GET /favorites` → populated foods
- `PUT /preferences` `{vegOnly?,spicePreference?,language?}`
- `GET /dashboard` → `{orders:{total,active},reservations,events,reviews,loyaltyPoints,spend}`
- Loyalty: `GET /loyalty` → `{points, transactions:[{points,type,reason,at}]}`

## 14. UPLOADS `POST /api/uploads` (auth) — multipart field `image` → `{url:'/uploads/...'}`

## 15. ADMIN DASHBOARD `/api/admin` (admin)
- `GET /stats` → `{totals:{revenue,orders,customers,reservations,events,pendingOrders,pendingReservations,pendingEvents,cancelledOrders},revenueSeries:[{date,orders,revenue}],salesByCategory:[{name,value}],orderStatusCounts:[{status,count}],recentActivity:[{type,label,at,amount?}],topItems:[{name,qty,revenue}]}`
- `GET /customers?search=&page=` → users + order counts · `PATCH /customers/:id` `{status}` (block/activate: `isBlocked` on user → login rejected)
- `GET /customers/:id` → profile + orders + reservations
- `GET /reports?from=&to=` → `{revenue,orders,avgOrderValue,byCategory,byPaymentMethod,cancellations}` · `GET /export/:entity` → **CSV** (`orders|customers|reservations|events|payments|reviews|messages`) with `Content-Disposition`
- `GET /coupons|reviews|messages|newsletter|faqs|testimonials|gallery|banners` + mutations (admin)
- `GET /settings` `PUT /settings` (admin)

## 16. QR / PUBLIC-utility
- `GET /api/tables/public/:tableNumber` → `{tableNumber, zone, capacity}` for QR table ordering page (falls back gracefully).
- `GET /api/health` → `{ok:true}`

---

## Money rules (server-side, never trust client)
- Unit price = `discountedPrice || price` + sum(customization.price) + sum(addOn.price), × qty.
- `subtotal` = Σ lineTotals. `discount` from coupon. `gst = (subtotal-discount) * GST_RATE%`. `serviceCharge = (subtotal-discount) * SERVICE_CHARGE_RATE%`. `deliveryFee` = settings.deliveryFee for delivery, 0 pickup/dinein. `total = subtotal-discount+gst+serviceCharge+deliveryFee`.
- Amounts in INR (paise for Razorpay ×100).

## Seed demo accounts
- admin@saffrontable.in / Admin@123 · customer priya@example.com / User@123
