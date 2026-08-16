# CoreBank — Opus Uygulama Promptu (Final)

Bu doküman, CoreBank web uygulamasının eksiksiz teknik şartnamesidir. Dışarıda referans verilen başka bir doküman yoktur; tüm kurallar, tablolar, endpoint'ler ve kısıtlar bu dosyanın içindedir.

---

## 1. Rolün ve hedefin

Sen kıdemli bir full-stack Java geliştiricisisin. Sıfırdan, çalışır, test edilmiş ve demo yapılabilir bir **web uygulaması** (CoreBank) geliştir.

Uygulama bir masaüstü `.exe` uygulaması değildir. Mimari şöyledir:

```text
Tarayıcı
  -> React + TypeScript frontend (localhost:5173)
  -> REST / JSON API
  -> Spring Boot backend (localhost:8080)
  -> PostgreSQL (localhost:5432)
```

Öncelik sırası:

1. Bu dokümandaki kurallara birebir uyum.
2. Para transferi ve loan state geçişlerinde doğruluk.
3. Test edilebilirlik.
4. Sade, okunaklı, modüler kod.
5. Demo için yeterli, kapsamı aşmayan kullanıcı arayüzü.

**Çalışma modu:** Tüm modülleri, testleri, migration'ları ve frontend sayfalarını **kesintisiz** olarak üret. Ara onay isteme, alternatif sorma veya "devam edeyim mi?" diye sorma. Bu dokümanda tanımlanmış her şeyi eksiksiz ve tek seferde uygula. Dokümanda açıkça belirtilmemiş bir uygulama detayıyla karşılaşırsan, dokümanın ruhuna en uygun kararı kendin ver ve devam et. Kararını kodun üstüne kısa bir yorum (`// Decision: ...`) olarak belirt.

---

## 2. Zorunlu teknoloji seti

### Backend

| Alan | Karar |
|---|---|
| Dil | Java 21 |
| Framework | Spring Boot 3.x, Spring Web MVC |
| Build | Maven |
| Veri erişimi | Spring Data JPA + Hibernate |
| Veritabanı | PostgreSQL |
| Migration | Flyway SQL migration |
| Güvenlik | Spring Security + JWT Bearer Token |
| Parola hash'i | BCrypt |
| Request validation | Jakarta Bean Validation |
| Test | JUnit 5, Spring Boot Test, Testcontainers PostgreSQL |
| Lokal DB | Docker Compose ile PostgreSQL |

### Frontend

| Alan | Karar |
|---|---|
| Framework | React 19 + TypeScript |
| Build | Vite |
| Stil | Tailwind CSS |
| Routing | React Router |
| Server state | TanStack Query |
| Form | React Hook Form + Zod |
| HTTP | Merkezi `fetch` tabanlı API client |
| Component test | Vitest + React Testing Library |

### Bilerek kullanılmayacaklar

Redis, Kafka, microservice mimarisi, distributed lock, CQRS, Saga, outbox, mesaj kuyruğu, global frontend state kütüphanesi (Redux vb.), refresh token, pagination, springdoc-openapi / Swagger UI ve karmaşık observability altyapısı kullanma.

---

## 3. Repository yapısı

Uygulama adı: **CoreBank**
Base package: `com.corebank`
Maven artifactId: `corebank`

Tek repository içinde aşağıdaki yapıyı oluştur:

```text
/
├── backend/
│   ├── pom.xml
│   ├── src/main/java/com/corebank/
│   │   ├── CoreBankApplication.java
│   │   ├── auth/
│   │   ├── customer/
│   │   ├── account/
│   │   ├── transfer/
│   │   ├── loan/
│   │   ├── notification/
│   │   ├── common/
│   │   └── config/
│   ├── src/main/resources/
│   │   ├── application.yml
│   │   ├── application-dev.yml
│   │   └── db/migration/
│   └── src/test/java/com/corebank/
├── frontend/
│   ├── package.json
│   └── src/
├── docker-compose.yml
├── README.md
└── .env.example
```

Her backend modülünde en fazla şu katmanlar olsun:

```text
api            -> controller, request DTO, response DTO
application    -> service, use case
domain         -> entity, enum, event, domain kuralı
infrastructure -> repository, dış entegrasyon adapter'ı
```

### Modül izolasyonu

Bir modül, başka modülün JPA repository'sine doğrudan erişemez.

✅ Doğru: `CustomerModule → Event → AccountModule`
✅ Doğru: `TransferModule → AccountService interface`
❌ Yanlış: `CustomerModule → AccountRepository`

Modüller arası iletişim tanımlanmış service interface'leri veya event'ler üzerinden gerçekleştirilir.

### Event iletişimi

Event'ler `Spring ApplicationEventPublisher` ile yayınlanır. Event listener'lar `@TransactionalEventListener(phase = AFTER_COMMIT)` ile dinler. Commit öncesi dinleme yapılmaz; böylece transaction rollback olduğunda event tetiklenmez.

### DTO kuralları

Request ve response DTO'ları Java `record` olarak tanımlanır. API response'larında asla JPA entity dönme; her endpoint için DTO kullan.

### Para temsili

Tüm parasal değerler `BigDecimal` ile temsil edilir; `scale = 2` (iki ondalık basamak). `double` veya `float` kullanma.

### Zaman temsili

Tüm `Timestamp` alanları UTC olarak saklanır ve ISO 8601 formatında (`2026-08-15T18:00:00Z`) serialize edilir.

---

## 4. Güvenlik ve auth kararları

- Kullanıcı parolalarını `BCryptPasswordEncoder` ile hash'le.
- JWT access token kullan; refresh token implement etme.
- Token, `HS256` ile imzalanır. Secret yalnızca environment variable olan `JWT_SECRET` üzerinden gelir; repoya secret yazma.
- Access token geçerliliği **30 dakika** olsun.
- Yetkiler yalnızca `CUSTOMER` ve `STAFF` rolleridir.
- Korumalı endpoint'lerde `Authorization: Bearer <token>` zorunludur.
- Frontend token'ı yalnızca `sessionStorage` içinde saklar. Merkezi API client token'ı header'a ekler; `401` alırsa session'ı temizleyip login sayfasına yönlendirir.
- CORS: Frontend development origin `http://localhost:5173`, production origin `FRONTEND_ORIGIN` environment variable'ından okunur. Yalnızca bu origin'ler kabul edilir.
- Backend default port: `8080`.

---

## 5. State Machine (Durum Makinesi)

### 5.1 KYC Durumları

İlgili entity: `Customer`
Enum adı: `KycStatus`

```text
PENDING_KYC  →  APPROVED   (STAFF onaylar)
PENDING_KYC  →  REJECTED   (STAFF reddeder)
```

- Yalnızca `PENDING_KYC` durumundaki kayda state değişikliği uygulanır.
- `APPROVED` veya `REJECTED` terminal durumlardır; geri alınamaz. Terminal durumdaki kayda state değişikliği denenirse `409 KYC_ALREADY_FINALIZED` döner.
- `APPROVED` olduğunda `CustomerApprovedEvent` fırlatılır; Account modülü otomatik hesap açar.
- STAFF onay/red yaptığında `kyc_reviewed_by` ve `kyc_reviewed_at` alanları aynı transaction'da yazılır.

### 5.2 Kredi Başvuru Durumları

İlgili entity: `LoanApplication`
Enum adı: `LoanStatus`

```text
PENDING      →  AI_REVIEWED   (AI değerlendirmesi tamamlandığında)
PENDING      →  APPROVED      (STAFF, AI beklemeden onaylar)
PENDING      →  REJECTED      (STAFF, AI beklemeden reddeder)
AI_REVIEWED  →  APPROVED      (STAFF onaylar)
AI_REVIEWED  →  REJECTED      (STAFF reddeder)
```

- **Kritik kural:** AI nihai kredi kararını **veremez**. AI yalnızca risk skoru, risk seviyesi, faktörler ve öneri üretir. `APPROVED` veya `REJECTED` kararı yalnızca STAFF tarafından verilebilir.
- `APPROVED` veya `REJECTED` terminal durumlardır. Terminal durumdaki kayda state değişikliği denenirse `409 LOAN_ALREADY_FINALIZED` döner.
- STAFF, `PENDING` durumundaki bir loan'a karar verdiğinde `ai_next_retry_at = null` yapılır (bekleyen retry job'unun boşuna çalışmaması için).
- Gecikmiş bir AI cevabı gelirse, AI sonucunu yazmadan önce kilit altında state kontrol edilir. Eğer state terminal (`APPROVED`/`REJECTED`) ise AI sonucu sessizce atılır, state değiştirilmez.

---

## 6. Veritabanı şeması

PostgreSQL üzerinde çalışır. ID'ler UUID olacaktır. Tüm ana domain tablolarında `created_at` ve `updated_at` alanları zorunludur (belirtilenler hariç).

### 6.1 Tablo: `users` (Auth Modülü)

| Kolon | Tip | Kısıt |
|---|---|---|
| `id` | UUID | PK |
| `email` | VARCHAR | Unique, Not Null |
| `password_hash` | VARCHAR | Not Null |
| `role` | VARCHAR | Not Null (CUSTOMER, STAFF) |
| `created_at` | TIMESTAMP | Not Null |
| `updated_at` | TIMESTAMP | Not Null |

### 6.2 Tablo: `customers` (Customer/KYC Modülü)

| Kolon | Tip | Kısıt |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | Unique, FK → users.id |
| `first_name` | VARCHAR | Not Null |
| `last_name` | VARCHAR | Not Null |
| `identity_number` | CHAR(11) | Unique, Not Null |
| `phone_number` | VARCHAR | Nullable |
| `monthly_income` | NUMERIC(15,2) | Not Null |
| `kyc_status` | VARCHAR | Not Null, Default: PENDING_KYC |
| `kyc_reviewed_by` | UUID | Nullable, FK → users.id |
| `kyc_reviewed_at` | TIMESTAMP | Nullable |
| `created_at` | TIMESTAMP | Not Null |
| `updated_at` | TIMESTAMP | Not Null |

### 6.3 Tablo: `accounts` (Account Modülü)

| Kolon | Tip | Kısıt |
|---|---|---|
| `id` | UUID | PK |
| `customer_id` | UUID | FK → customers.id |
| `iban` | VARCHAR | Unique |
| `balance` | NUMERIC(15,2) | Not Null, Default: 0.00 |
| `currency` | VARCHAR(3) | Not Null, Default: TRY |
| `is_active` | BOOLEAN | Not Null, Default: true |
| `created_at` | TIMESTAMP | Not Null |
| `updated_at` | TIMESTAMP | Not Null |

IBAN formatı: `"TR" + 24 haneli rastgele sayı`. Gerçek IBAN doğrulama algoritması (mod 97) uygulanmaz; bu bir MVP kararıdır. Uniqueness DB constraint ile garanti edilir.

### 6.4 Tablo: `transfers` (Transfer Modülü)

| Kolon | Tip | Kısıt |
|---|---|---|
| `id` | UUID | PK |
| `sender_account_id` | UUID | Not Null, FK → accounts.id |
| `receiver_account_id` | UUID | Not Null, FK → accounts.id |
| `receiver_iban` | VARCHAR | Not Null |
| `amount` | NUMERIC(15,2) | Not Null |
| `description` | VARCHAR | Nullable |
| `status` | VARCHAR | Not Null (COMPLETED, FAILED) |
| `initiated_by_user_id` | UUID | Not Null, FK → users.id |
| `idempotency_key` | UUID | Not Null |
| `request_fingerprint` | CHAR(64) | Not Null |
| `created_at` | TIMESTAMP | Not Null |

`receiver_iban` alanı, transfer sırasındaki IBAN'ın tarihsel kaydıdır; alıcı hesabını daha sonra kapatsa bile bu kayıt değişmez.

Bu tabloda `updated_at` yoktur; transfer kaydı oluşturulduktan sonra güncellenmez.

### 6.5 Tablo: `loan_applications` (Loan Modülü)

| Kolon | Tip | Kısıt |
|---|---|---|
| `id` | UUID | PK |
| `customer_id` | UUID | FK → customers.id |
| `requested_amount` | NUMERIC(15,2) | Not Null |
| `term_months` | INTEGER | Not Null |
| `loan_status` | VARCHAR | Not Null, Default: PENDING |
| `ai_risk_score` | SMALLINT | Nullable, 1-100 arası |
| `ai_risk_level` | VARCHAR | Nullable (LOW, MEDIUM, HIGH) |
| `ai_risk_summary` | TEXT | Nullable |
| `ai_recommendation` | VARCHAR | Nullable (AUTO_APPROVE, MANUAL_REVIEW, AUTO_REJECT) |
| `ai_attempt_count` | SMALLINT | Not Null, Default: 0 |
| `ai_next_retry_at` | TIMESTAMP | Nullable |
| `ai_last_error` | TEXT | Nullable |
| `reviewed_by` | UUID | Nullable, FK → users.id |
| `reviewed_at` | TIMESTAMP | Nullable |
| `created_at` | TIMESTAMP | Not Null |
| `updated_at` | TIMESTAMP | Not Null |

AI değerlendirme çıktı formatı (Backend şema ve değer aralıklarını doğrulamalıdır; geçersiz çıktı kabul edilmez):

```json
{
  "riskScore": 72,
  "riskLevel": "MEDIUM",
  "summary": "Gelir ve mevcut finansal yükümlülükler nedeniyle orta risk.",
  "factors": ["Yüksek borç/gelir oranı", "Gelir stabilitesi düşük"],
  "recommendation": "MANUAL_REVIEW"
}
```

### 6.6 Tablo: `notifications` (Notification Modülü)

| Kolon | Tip | Kısıt |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | FK → users.id |
| `message` | TEXT | Not Null |
| `created_at` | TIMESTAMP | Not Null |

Notification modülü **yalnızca backend'de** çalışan sessiz bir event listener'dır. REST endpoint'i ve frontend sayfası **yoktur**. Event'leri dinler ve `notifications` tablosuna kayıt yazar. Bu modül, event-driven mimarinin çalıştığını kanıtlamak içindir.

### 6.7 Zorunlu DB index'leri ve constraint'ler

Flyway migration'larına aşağıdakiler eklenir:

```sql
-- Transfer idempotency
CREATE UNIQUE INDEX uq_transfers_initiator_idempotency
ON transfers (initiated_by_user_id, idempotency_key);

-- Müşteri başına yalnızca bir aktif kredi başvurusu
CREATE UNIQUE INDEX uq_active_loan_per_customer
ON loan_applications (customer_id)
WHERE loan_status IN ('PENDING', 'AI_REVIEWED');

-- Müşteri başına yalnızca bir aktif hesap
CREATE UNIQUE INDEX uq_active_account_per_customer
ON accounts (customer_id)
WHERE is_active = true;
```

---

## 7. Event Contract (Olay Sözleşmeleri)

Event payload'larına bu contract dışında yeni alan eklenemez.

### CustomerApprovedEvent
```json
{ "customerId": "UUID", "timestamp": "ISO 8601" }
```
Tetikleyici: KYC durumu `APPROVED` olduğunda (commit sonrası).
Dinleyici: Account modülü → Otomatik hesap açar. Aktif account unique index sayesinde tekrar tüketilirse ikinci hesap oluşmaz.

### TransferCompletedEvent
```json
{ "transferId": "UUID", "senderUserId": "UUID", "receiverUserId": "UUID", "amount": 250.00, "timestamp": "ISO 8601" }
```
Tetikleyici: Transfer başarıyla tamamlandığında (commit sonrası).
Dinleyici: Notification modülü → Bildirim kaydı oluşturur.

### LoanApprovedEvent
```json
{ "loanId": "UUID", "customerId": "UUID", "timestamp": "ISO 8601" }
```
Tetikleyici: Kredi başvurusu personel tarafından onaylandığında (commit sonrası).
Dinleyici: Notification modülü → Bildirim kaydı oluşturur.

### LoanRejectedEvent
```json
{ "loanId": "UUID", "customerId": "UUID", "timestamp": "ISO 8601" }
```
Tetikleyici: Kredi başvurusu personel tarafından reddedildiğinde (commit sonrası).
Dinleyici: Notification modülü → Bildirim kaydı oluşturur.

---

## 8. API sözleşmesi

### 8.1 Standart hata formatı (tüm endpoint'ler)

```json
{ "code": "INSUFFICIENT_BALANCE", "message": "Yetersiz bakiye.", "timestamp": "ISO 8601" }
```

| HTTP Kodu | Anlam |
|---|---|
| 400 | Validation / Business Rule Error |
| 401 | Authentication Required |
| 403 | Yetersiz Yetki (Forbidden) |
| 404 | Kaynak Bulunamadı |
| 409 | State / Resource Conflict |
| 500 | Beklenmeyen Sunucu Hatası |

Tüm hata kodları:

```text
INSUFFICIENT_BALANCE
IDEMPOTENCY_KEY_REUSED
INVALID_IDEMPOTENCY_KEY
ACTIVE_LOAN_APPLICATION_EXISTS
ACTIVE_ACCOUNT_ALREADY_EXISTS
KYC_NOT_PENDING
KYC_ALREADY_FINALIZED
LOAN_ALREADY_FINALIZED
TRANSFER_SELF_TRANSFER_NOT_ALLOWED
ACCOUNT_NOT_FOUND
CUSTOMER_NOT_FOUND
LOAN_NOT_FOUND
EMAIL_ALREADY_EXISTS
IDENTITY_NUMBER_ALREADY_EXISTS
KYC_NOT_APPROVED
```

Tüm controller'larda tutarlı hata formatı sağlamak için `@RestControllerAdvice` ile merkezi bir exception handler oluştur. Domain-specific exception'lar fırlatılır ve handler bunları standart hata formatına dönüştürür. Controller'lar içinde try-catch ile hata yakalama.

### 8.2 Auth API

**`POST /api/v1/auth/register`**
- Req: `{ "email": "ege@test.com", "password": "securePass123" }`
- Res (201): `{ "id": "UUID", "email": "ege@test.com", "role": "CUSTOMER" }`

**`POST /api/v1/auth/login`**
- Req: `{ "email": "ege@test.com", "password": "securePass123" }`
- Res (200): `{ "token": "jwt.token.here", "role": "CUSTOMER" }`

### 8.3 Customer / KYC API

**`POST /api/v1/customers`** — CUSTOMER, KYC başvuru formu
- Req: `{ "firstName": "Ege", "lastName": "B.", "identityNumber": "12345678901", "phoneNumber": "05551234567", "monthlyIncome": 50000 }`
- Res (201): `{ "id": "UUID", "kycStatus": "PENDING_KYC" }`
- Bir kullanıcının yalnızca bir customer kaydı olabilir.

**`GET /api/v1/customers/me`** — CUSTOMER, kendi profilini görür
- Res (200): `{ "id": "UUID", "firstName": "Ege", "lastName": "B.", "identityNumber": "123****8901", "phoneNumber": "05551234567", "monthlyIncome": 50000, "kycStatus": "APPROVED" }`
- `identityNumber` maskeli döner (ilk 3 ve son 4 hane görünür).

**`GET /api/v1/customers/pending`** — STAFF, onay bekleyen başvurular
- Res (200): `[{ "id": "UUID", "firstName": "...", "lastName": "...", "monthlyIncome": 50000, "kycStatus": "PENDING_KYC", "createdAt": "..." }]`

**`POST /api/v1/customers/{id}/approve`** — STAFF
- Res (200): `{ "id": "UUID", "kycStatus": "APPROVED" }`
- Yalnızca `PENDING_KYC` → `APPROVED`. Aksi halde `409 KYC_ALREADY_FINALIZED`.

**`POST /api/v1/customers/{id}/reject`** — STAFF
- Res (200): `{ "id": "UUID", "kycStatus": "REJECTED" }`
- Yalnızca `PENDING_KYC` → `REJECTED`. Aksi halde `409 KYC_ALREADY_FINALIZED`.

### 8.4 Account API

**`GET /api/v1/accounts/my-accounts`** — CUSTOMER
- Res (200): `[{ "id": "UUID", "iban": "TR1234567890123456789012", "balance": 5000.00, "currency": "TRY", "isActive": true }]`
- Yalnızca authenticated customer'ın kendi hesaplarını döner.

### 8.5 Transfer API

**`POST /api/v1/transfers`** — CUSTOMER
- Header: `Idempotency-Key: UUID` (zorunlu)
- Req: `{ "senderAccountId": "UUID", "receiverIban": "TR098...", "amount": 250.00, "description": "Kira ödemesi" }`
- Res (200): `{ "id": "UUID", "senderAccountId": "UUID", "receiverIban": "TR098...", "amount": 250.00, "description": "Kira ödemesi", "status": "COMPLETED", "createdAt": "..." }`
- Error (400): `INSUFFICIENT_BALANCE`, `TRANSFER_SELF_TRANSFER_NOT_ALLOWED`, `INVALID_IDEMPOTENCY_KEY`
- Error (409): `IDEMPOTENCY_KEY_REUSED`
- Kendi hesabına transfer yapılamaz.

### 8.6 Loan API

**`POST /api/v1/loans/apply`** — CUSTOMER (yalnızca KYC onaylı)
- Req: `{ "requestedAmount": 50000, "termMonths": 12 }`
- Res (201): `{ "id": "UUID", "loanStatus": "PENDING", "createdAt": "..." }`
- KYC onaylı olmayan müşteri başvuru yapamaz: `400 KYC_NOT_APPROVED`.
- Halihazırda aktif başvurusu varsa: `409 ACTIVE_LOAN_APPLICATION_EXISTS`.

**`GET /api/v1/loans/my-loans`** — CUSTOMER
- Res (200): `[{ "id": "UUID", "requestedAmount": 50000, "termMonths": 12, "loanStatus": "AI_REVIEWED", "aiRiskScore": 72, "aiRiskLevel": "MEDIUM", "aiRecommendation": "MANUAL_REVIEW", "createdAt": "...", "reviewedAt": null }]`

**`GET /api/v1/loans/review-queue`** — STAFF
- Yalnız `AI_REVIEWED` durumundaki başvuruları döner.
- Response: loan id, müşteri adı/soyadı, talep tutarı, vade, AI risk score/level/summary/recommendation ve createdAt.

**`POST /api/v1/loans/{id}/approve`** — STAFF
- Res (200): `{ "id": "UUID", "loanStatus": "APPROVED", "reviewedBy": "UUID", "reviewedAt": "..." }`
- `PENDING` veya `AI_REVIEWED` → `APPROVED`. Terminal state ise `409 LOAN_ALREADY_FINALIZED`.

**`POST /api/v1/loans/{id}/reject`** — STAFF
- Res (200): `{ "id": "UUID", "loanStatus": "REJECTED", "reviewedBy": "UUID", "reviewedAt": "..." }`
- `PENDING` veya `AI_REVIEWED` → `REJECTED`. Terminal state ise `409 LOAN_ALREADY_FINALIZED`.

### 8.7 Yetkilendirme kuralları

| Kural | Açıklama |
|---|---|
| CUSTOMER kendi kaynağına erişir | Bir müşteri yalnızca kendi hesabını, kredilerini, profilini görebilir |
| CUSTOMER başkasının verisine erişemez | Başka müşterinin KYC, hesap veya kredi bilgilerine erişim yasak |
| CUSTOMER state değiştiremez | KYC veya Loan durumunu APPROVED/REJECTED yapamaz |
| STAFF değerlendirme yapar | KYC onay/red ve Kredi onay/red yalnızca STAFF'a ait |

---

## 9. Teknik implementasyon detayları

### 9.1 Transfer idempotency

`request_fingerprint`, canonicalleştirilmiş transfer iş alanlarının SHA-256 hash'idir:

```text
receiverIban + amount + description
```

Canonicalleştirme kuralları:
- `receiverIban`: boşlukları kaldır, büyük harfe dönüştür.
- `amount`: `BigDecimal.stripTrailingZeros().toPlainString()` ile temsil et.
- `description`: `null` → boş metin; baştaki ve sondaki boşlukları kaldır.
- Alanları sabit sırada `|` ayracıyla birleştir; sonra SHA-256 uygula.

İdempotency algoritması:

1. Caller kullanıcı kimliği ve header UUID formatı doğrulanır. Geçersiz format → `400 INVALID_IDEMPOTENCY_KEY`.
2. Aynı `(initiated_by_user_id, idempotency_key)` için kayıt varsa fingerprint karşılaştırılır.
3. Fingerprint aynıysa ilk `TransferResponse` döner; yeni debit, credit, event veya transfer kaydı oluşturulmaz.
4. Fingerprint farklıysa `409 IDEMPOTENCY_KEY_REUSED` dön; transaction veya hesap kilidi başlatma.
5. Ön kontrol kaydı bulamazsa yeni transfer transaction'ına gir.
6. Transaction içinde, debit/credit yapılmadan önce transfer kaydını unique index'i tetikleyecek biçimde oluşturmaya çalış.
7. Unique-constraint ihlali oluşursa mevcut transaction'ı rollback et. Yeni, read-only bir sorguda ilk transferi yeniden oku: fingerprint aynıysa ilk response'u döndür; farklıysa `409 IDEMPOTENCY_KEY_REUSED` döndür.
8. Unique conflict sonrası aynı hata transaction'ı içinde sorguya devam etme. PostgreSQL transaction'ı hata sonrası abort durumunda olduğundan yeniden okuma yeni transaction kapsamındadır.

Bir idempotency conflict'inde hiç bakiye hareketi olmamalıdır.

### 9.2 Transfer concurrency

Transfer işlemi tek `@Transactional` kapsamda çalışır.

1. Alıcı IBAN çözülür, sender ve receiver account UUID'leri alınır.
2. UUID'ler **artan sırada** sıralanır (deadlock önleme).
3. İlk account, `PESSIMISTIC_WRITE` / `SELECT FOR UPDATE` ile ayrı sorguda kilitlenir.
4. İkinci account, aynı yöntemle ayrı sorguda kilitlenir.
5. Yalnızca iki kilit de alındıktan sonra `sender.balance >= amount` kontrol edilir.
6. Sender debit, receiver credit ve transfer kaydı aynı transaction içinde commit edilir.
7. Hata oluşursa transaction rollback edilir; `COMPLETED` kayıt veya event oluşmaz.

Repository:
```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select a from Account a where a.id = :id")
Optional<Account> findByIdForUpdate(UUID id);
```

İki UUID için bu metot iki ayrı çağrıyla, mutlaka artan UUID sırasında kullanılır. Kilitsiz önceki bakiye okumasına güvenme.

### 9.3 Loan karar concurrency

1. STAFF approve veya reject çağrısında loan satırını `PESSIMISTIC_WRITE` ile kilitle.
2. Kilit alındıktan sonra state'in `PENDING` veya `AI_REVIEWED` olduğunu yeniden kontrol et.
3. Terminal state (`APPROVED`/`REJECTED`) ise `409 LOAN_ALREADY_FINALIZED` dön.
4. Geçerliyse hedef state'e geçir; `reviewed_by`, `reviewed_at` alanlarını aynı transaction'da yaz.
5. Eğer eski state `PENDING` ise `ai_next_retry_at = null` yap.
6. Commit sonrasında yalnızca bir tane `LoanApprovedEvent` veya `LoanRejectedEvent` yayınla.

### 9.4 AI retry mekanizması

Davranış:
- İlk assessment denemesi, loan oluşturulduktan sonra çağrılır.
- İlk çağrı dahil en fazla **3 deneme** vardır.
- İlk başarısızlıktan sonra: `ai_attempt_count = 1`, `ai_next_retry_at = now + 5 seconds`.
- İkinci başarısızlıktan sonra: `ai_attempt_count = 2`, `ai_next_retry_at = now + 30 seconds`.
- Üçüncü başarısızlıkta: `ai_attempt_count = 3`, `ai_next_retry_at = null`; loan `PENDING` kalır.
- Her hata `ai_last_error` alanına güvenli, kısa hata özeti olarak yazılır. Secret veya API key loglanmaz.
- Spring `@Scheduled` job, retry zamanı gelmiş `PENDING` başvuruları arar. Job interval'i 1 saniye olabilir.
- Geçerli assessment mevcutsa yeniden AI çağrısı yapılmaz.
- **Terminal state koruması:** AI sonucunu yazmadan önce loan satırı kilit altında okunur. Eğer state terminal (`APPROVED`/`REJECTED`) ise AI sonucu sessizce atılır ve state değiştirilmez.
- Yalnız doğrulanmış output, risk alanlarını yazar ve state'i `AI_REVIEWED` yapar.

Yeni AI state'i, yeni retry endpoint'i, queue, Kafka veya Redis ekleme.

### 9.5 AI sağlayıcısı

Gerçek AI sağlayıcısı bu aşamada seçilmemiştir:

- Loan modülünde provider-agnostic bir `AiAssessmentClient` arayüzü tanımla.
- Varsayılan olarak `MockAiAssessmentClient` kullan.
- Mock, geçerli AI response şemasını deterministik olarak üretir ve testte hata senaryoları simüle edilebilir.
- Uygulama hiçbir dış AI API çağrısı, API key veya provider SDK bağımlılığı içermez.
- Gerçek sağlayıcı ileride aynı arayüzü implemente ederek eklenecektir.

Mock çıktısı izinli enum'ları kullanır. AI hiçbir koşulda loan'ı doğrudan `APPROVED` veya `REJECTED` yapmaz.

---

## 10. Frontend gereksinimleri

### Rotalar

```text
/login
/register
/dashboard
/profile
/transfer
/loans
/staff/kyc
/staff/loans
```

### Sayfalar

- **Login ve register:** validation, API hata mesajı gösterimi ve role-bazlı yönlendirme (CUSTOMER → `/dashboard`, STAFF → `/staff/kyc`).
- **Customer dashboard:** hesap bakiyesi, IBAN, KYC durumu ve kısa loan özeti.
- **Profile:** müşteri bilgisi ve KYC state'i.
- **Transfer:** receiver IBAN, amount, description alanları; submit anında frontend `crypto.randomUUID()` ile UUID üretip `Idempotency-Key` header'ı olarak gönderir. Loading state'de çift submit engellenir.
- **Loans:** loan başvuru formu ve müşterinin kendi başvurularının state/risk bilgisi listesi.
- **STAFF KYC:** `PENDING_KYC` müşteri listesi; her satırda müşteri bilgileri ve approve/reject butonları.
- **STAFF loans:** `AI_REVIEWED` review queue; AI değerlendirmesini (risk score, level, summary, recommendation) gösterir ve approve/reject işlemi sunar.

### Frontend kuralları

- Route guard ile CUSTOMER ve STAFF ekranlarını ayır. Yetkisiz erişim login'e yönlendirir.
- API çağrılarını merkezi `apiClient` ve TanStack Query üzerinden yap.
- Request/response TypeScript tiplerini backend DTO'ları ile eşleştir.
- Form alanları React Hook Form + Zod ile doğrulanır.
- Server state'i Redux veya benzeri global store'a taşıma.
- Hata response'undaki `message` alanını kullanıcıya toast veya inline mesaj olarak göster; teknik stack trace gösterme.
- Basit, profesyonel ve responsive arayüz tasarla; harici tasarım kütüphanesi (MUI, Ant Design vb.) ekleme. Tailwind CSS yeterlidir.
- Renk paleti: Kurumsal bankacılık tonu (mavi/beyaz/gri ağırlıklı). Tasarım kararlarını kendin ver.

---

## 11. Flyway ve konfigürasyon kuralları

- PostgreSQL şemasını yalnızca Flyway migration'ları oluşturur.
- `spring.jpa.hibernate.ddl-auto=validate` kullan; `create`, `update` veya `create-drop` kullanma.
- Migration dosyalarını numaralı ve açıklayıcı tut: `V1__initial_schema.sql`, `V2__transfer_idempotency_constraints.sql` gibi.
- PostgreSQL'e özgü partial unique index ve row-lock davranışları için H2 kullanma.
- `.env.example` içinde yalnızca örnek variable adları bulunur: `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `JWT_SECRET`, `FRONTEND_ORIGIN`.
- Gerçek secret veya parola commit etme.
- `docker-compose.yml`, yalnızca PostgreSQL servisini içerir.
- Spring profilleri: `dev` (varsayılan) ve `prod`. Seed data yalnızca `dev` profilinde yüklenir.

---

## 12. Zorunlu testler

Backend integration testleri Testcontainers PostgreSQL ile çalışmalıdır.

### Transfer testleri

1. Aynı kullanıcı, aynı idempotency key ve aynı body ile iki istek gönderdiğinde yalnız bir transfer oluşur; bakiye yalnız bir kez hareket eder; ikinci response ilk response ile aynıdır.
2. Aynı kullanıcı, aynı idempotency key ve farklı body ile istek gönderdiğinde `409 IDEMPOTENCY_KEY_REUSED` döner; bakiye hareketi olmaz.
3. Aynı key ile iki eşzamanlı transfer isteğinde yalnız biri transfer yaratır; toplam bakiye korunur.
4. Aynı gönderici hesap üzerinden eşzamanlı iki farklı transferde yetersiz bakiye nedeniyle en fazla uygun olan işlem/işlemler başarılı olur; bakiye negatif olmaz.
5. Ters yönlü iki transferde hesapların deterministik kilit sırası nedeniyle deadlock oluşmaz veya transaction kontrollü sonuçlanır; toplam bakiye korunur.

### Loan testleri

6. Terminal state (`APPROVED`/`REJECTED`) olan loan için approve/reject çağrısı `409 LOAN_ALREADY_FINALIZED` döner.
7. `PENDING` loan için STAFF approve çağrısı başarılı olur ve `ai_next_retry_at = null` yapılır.
8. Aynı `AI_REVIEWED` loan için eşzamanlı approve/reject çağrılarından yalnız biri state'i değiştirir.
9. Aynı müşteri için eşzamanlı ikinci aktif loan başvurusu DB unique index nedeniyle oluşmaz.

### AI testleri

10. AI geçersiz output ürettiğinde loan `PENDING` kalır ve `AI_REVIEWED` olmaz.
11. AI'nin ilk iki denemesi başarısız, üçüncüsü başarılı olduğunda doğru retry zamanları kullanılır ve yalnız geçerli son assessment yazılır.
12. Üç AI denemesi de başarısız olduğunda loan `PENDING`, `ai_attempt_count = 3` ve `ai_next_retry_at = null` olur.
13. Loan terminal state'deyken gecikmiş AI cevabı gelirse state değişmez ve AI sonucu yazılmaz.

### Yetkilendirme testleri

14. CUSTOMER başka bir kullanıcının account, loan kaydına erişemez.
15. STAFF olmayan kullanıcı review queue, KYC approve/reject veya loan karar endpoint'lerine `403` alır.

### Frontend testleri

16. Role-based route guard doğru role'ü yönlendiriyor.
17. Transfer formunun UUID idempotency key üretmesi ve loading state'de çift submit'i engellemesi.
18. API `409` hata mesajının kullanıcıya gösterilmesi.
19. STAFF loan queue'da yalnız karar verilebilir (`AI_REVIEWED`) başvuruların gösterilmesi.

---

## 13. Teslim ve çalışma kriterleri

Teslim etmeden önce:

1. Backend testlerini çalıştır ve başarılı olduklarını doğrula.
2. Frontend type-check (`tsc --noEmit`), test (`vitest run`) ve production build (`vite build`) işlemlerini çalıştır ve doğrula.
3. Flyway migration'larının boş PostgreSQL üzerinde başarıyla çalıştığını doğrula.
4. README'ye lokal kurulum adımları, Docker PostgreSQL başlatma, backend/frontend çalıştırma, test komutları ve demo kullanıcılarını yaz.
5. Uygulanmamış endpoint, sahte başarılı test, `TODO`, secret veya sözleşme dışı feature bırakma.

### Demo seed data

`V999__seed_demo_data.sql` adında bir Flyway migration ile aşağıdaki demo verileri oluştur. Bu migration yalnızca `dev` profilinde çalışır:

| Kullanıcı | Email | Şifre (BCrypt hash'lenmiş) | Rol | Durum |
|---|---|---|---|---|
| Demo Staff | `staff@corebank.com` | `password123` | STAFF | — |
| Demo Customer (Onaylı) | `customer@corebank.com` | `password123` | CUSTOMER | KYC: APPROVED, Hesap: aktif, Bakiye: 5000.00 TRY |
| Demo Customer (Bekleyen) | `pending@corebank.com` | `password123` | CUSTOMER | KYC: PENDING_KYC, Hesap: yok |

### README yapısı

README.md en az şu bölümleri içerir:
- Proje açıklaması (1-2 cümle)
- Ön gereksinimler (Java 21, Node 20+, Docker)
- Kurulum ve çalıştırma adımları (backend + frontend + PostgreSQL)
- Demo kullanıcıları ve şifreleri
- Test komutları
- Kısa "Gelecek iyileştirmeler" bölümü

Sadece gerekli dosyaları üret. Kapsam dışı iyileştirme önerilerini uygulama; varsa README sonunda belirt.

---

## 14. Değiştirilemez kurallar

Bu doküman dışına çıkılamaz. Aşağıdaki kararlar değiştirilemez:

1. Tanımlanmış tablolar kaldırılamaz; yeni tablo oluşturulamaz.
2. Tanımlanmış kolonlar dışında yeni kolon eklenemez.
3. Tanımlanmış state'ler değiştirilemez; yeni state eklenemez.
4. State transition kuralları değiştirilemez.
5. API path'leri değiştirilemez.
6. API rollerinin yetkileri değiştirilemez.
7. Event isimleri ve payload sözleşmeleri değiştirilemez.
8. AI nihai kredi kararını veremez.
9. Modüller başka modülün repository katmanına doğrudan erişemez.
10. Notification modülünün REST endpoint'i ve frontend sayfası yoktur.
    > **Not (v2.0 güncellemesi):** Bu kural, projenin ilk (v1) sözleşme aşamasında geçerliydi. v2.0 kapsamında (bkz. FAZ 4 — Bildirim Motoru), kullanıcı deneyimini doğrudan iyileştiren iki yönlü bir bildirim modülü (NotificationController, NotificationBell) bilinçli olarak eklenmiştir. Bu, orijinal kısıtın insan analist tarafından onaylanmış, gerekçeli bir kapsam genişletmesidir — fark edilmemiş bir sapma değildir.
11. Transaction history, pagination, Redis, Kafka ve bu dokümanda listelenmeyen teknolojiler eklenemez.
