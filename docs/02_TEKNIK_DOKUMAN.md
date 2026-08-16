# CoreBank — Teknik Doküman

**Proje:** CoreBank (Kurumsal Bankacılık Platformu)  
**Sürüm:** v2.0-FINAL  
**Tarih:** 2026-08-16  
**Hazırlayan:** Ege Bozkurt (Sistem Analisti)  
**Değerlendirme Kriteri:** Bölüm 29.9-B — Teknik Tasarım ve Mimari

---

## 1. Mimari Genel Bakış

### 1.1 Mimari Desen: Modular Monolith

CoreBank, **Modular Monolith** (Modüler Monolit) mimari desenini benimser. Tek bir Spring Boot process'i içinde çalışır, ancak modüller birbirinden izole paket yapısıyla ayrılmıştır.

**Neden Modular Monolith?**
- MVP kapsamında mikroservis karmaşıklığı (ayrı portlar, container'lar, network gecikmesi) gereksizdir.
- Paketler izole olduğu için ileride mikroservise dönüşüm tek günde yapılabilir.
- Geliştirme hızı ve debug kolaylığı sağlar.

### 1.2 Sistem Mimarisi

```
┌─────────────────────────────────────────────────────────────────────┐
│                        KULLANICI (Tarayıcı)                        │
└──────────────┬────────────────────────────┬─────────────────────────┘
               │                            │
               ▼                            ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│   frontend-customer      │  │   frontend-staff         │
│   React 19 + TypeScript  │  │   React 19 + TypeScript  │
│   Vite + Tailwind CSS    │  │   Vite + Tailwind CSS    │
│   Port: 5173             │  │   Port: 5174             │
│                          │  │                          │
│   Sayfalar:              │  │   Sayfalar:              │
│   /login                 │  │   /login                 │
│   /register              │  │   /staff/kyc             │
│   /dashboard             │  │   /staff/loans           │
│   /profile               │  │                          │
│   /transfer              │  │                          │
│   /loans                 │  │                          │
└────────────┬─────────────┘  └────────────┬─────────────┘
             │ REST / JSON                  │ REST / JSON
             │ Authorization: Bearer <JWT>  │
             └──────────────┬───────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    BACKEND (Spring Boot 3.3.2)                      │
│                    Java 21 — Port: 8080                             │
│                                                                     │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐          │
│  │   Auth    │ │ Customer  │ │  Account  │ │ Transfer  │          │
│  │  Module   │ │ /KYC Mod. │ │  Module   │ │  Module   │          │
│  └───────────┘ └─────┬─────┘ └─────▲─────┘ └───────────┘          │
│                      │  Event      │                                │
│                      └─────────────┘                                │
│  ┌───────────┐ ┌──────────────┐ ┌───────────┐                     │
│  │   Loan    │ │ Notification │ │ Analytics │                     │
│  │  Module   │ │   Module     │ │  Module   │                     │
│  └───────────┘ └──────────────┘ └───────────┘                     │
│                                                                     │
│  ┌──────────────────────────────────────────┐                      │
│  │  Spring Security (JWT Filter Chain)       │                      │
│  │  @RestControllerAdvice (Global Error)     │                      │
│  │  Flyway (DB Migration)                    │                      │
│  └──────────────────────────────────────────┘                      │
└─────────────────────────────┬───────────────────────────────────────┘
                              │ JDBC / JPA
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    PostgreSQL 16 (Docker)                           │
│                    Port: 5432                                       │
│                                                                     │
│   Tablolar: users, customers, accounts, transfers,                 │
│             loan_applications, notifications, transactions         │
└─────────────────────────────────────────────────────────────────────┘
```

### 1.3 Frontend Mimari Ayrımı

| Uygulama | Hedef Kullanıcı | Port | Gerekçe |
|:---|:---|:---|:---|
| `frontend-customer` | Banka müşterisi (B2C) | 5173 | Müşteri verilerine erişim, güvenlik izolasyonu |
| `frontend-staff` | Banka personeli (B2E) | 5174 | Yönetim fonksiyonları, farklı yetki seti |

Bu ayrım kurumsal bankacılık standartlarına uygun kanal izolasyonu sağlar. Müşteri ve personel uygulamaları birbirinin kod tabanını paylaşmaz.

---

## 2. Teknoloji Yığını (Tech Stack)

### 2.1 Backend

| Katman | Teknoloji | Sürüm | Gerekçe |
|:---|:---|:---|:---|
| Dil | Java | 21 LTS | Virtual Threads, modern API'ler, uzun vadeli destek |
| Framework | Spring Boot | 3.3.2 | Enterprise standart, geniş ekosistem |
| Web | Spring Web MVC | — | RESTful API geliştirme |
| Güvenlik | Spring Security + JWT | — | Stateless authentication, rol bazlı yetkilendirme |
| ORM | Spring Data JPA + Hibernate | — | Veritabanı abstraction, repository pattern |
| Migration | Flyway | — | Versiyon kontrollü şema yönetimi |
| Validation | Jakarta Bean Validation | — | Request DTO doğrulama |
| Parola | BCryptPasswordEncoder | — | Güvenli parola hash'leme |
| Test | JUnit 5 + Testcontainers | — | Gerçek PostgreSQL ile integration test |
| Build | Maven | — | Bağımlılık yönetimi, build lifecycle |

### 2.2 Frontend

| Katman | Teknoloji | Sürüm | Gerekçe |
|:---|:---|:---|:---|
| Framework | React | 19 | Component-based UI, hooks API |
| Dil | TypeScript | — | Tip güvenliği, IDE desteği |
| Build | Vite | — | Hızlı HMR, optimize edilmiş production build |
| Stil | Tailwind CSS | — | Utility-first CSS, hızlı geliştirme |
| Routing | React Router | — | SPA client-side routing |
| Server State | TanStack React Query | — | Otomatik cache, refetch, background sync |
| Form | React Hook Form + Zod | — | Performanslı form yönetimi, schema validation |
| HTTP | Merkezi fetch-based API client | — | Token yönetimi, hata interceptor |
| Test | Vitest + React Testing Library | — | Component testleri |

### 2.3 Altyapı

| Bileşen | Teknoloji | Konfigürasyon |
|:---|:---|:---|
| Veritabanı | PostgreSQL 16 | Docker Compose |
| Container | Docker + Docker Compose | `docker-compose.yml` |
| Ortam Değişkenleri | `.env` / `application.yml` | `POSTGRES_DB`, `JWT_SECRET`, `FRONTEND_ORIGIN` |

### 2.4 Bilinçli Olarak Kullanılmayanlar

Redis, Kafka, mikroservis mimarisi, distributed lock, CQRS, Saga, outbox pattern, mesaj kuyruğu, Redux/Zustand, refresh token, pagination, springdoc-openapi/Swagger UI.

---

## 3. Katman Mimarisi

Her backend modülü aşağıdaki katmanlı yapıyı izler:

```
┌─────────────────────────────────┐
│  api (Controller Layer)         │
│  ├── XxxController.java         │  ← REST endpoint'leri
│  ├── XxxRequest.java (record)   │  ← Request DTO
│  └── XxxResponse.java (record)  │  ← Response DTO
├─────────────────────────────────┤
│  application (Service Layer)    │
│  └── XxxService.java            │  ← İş mantığı, transaction yönetimi
├─────────────────────────────────┤
│  domain (Domain Layer)          │
│  ├── Xxx.java (Entity)          │  ← JPA entity
│  ├── XxxStatus.java (Enum)      │  ← Durum enum'ları
│  └── XxxEvent.java              │  ← Domain event'leri
├─────────────────────────────────┤
│  infrastructure (Infra Layer)   │
│  ├── XxxRepository.java         │  ← Spring Data JPA repository
│  └── XxxAdapter.java            │  ← Dış entegrasyon adapter'ları
└─────────────────────────────────┘
```

**Modül İzolasyon Kuralı:** Bir modül, başka modülün repository'sine doğrudan erişemez. Modüller arası iletişim service interface'leri veya event'ler üzerinden gerçekleştirilir.

---

## 4. Veri Modeli (ER Diyagramı)

```
┌──────────────────┐          ┌────────────────────────┐
│      users       │          │       customers        │
├──────────────────┤          ├────────────────────────┤
│ id (PK, UUID)    │◄────┐    │ id (PK, UUID)          │
│ email (UQ)       │     │    │ user_id (FK, UQ)───────┤──► users.id
│ password_hash    │     │    │ first_name             │
│ role             │     │    │ last_name              │
│ created_at       │     │    │ identity_number (UQ)   │
│ updated_at       │     │    │ phone_number           │
└──────────────────┘     │    │ monthly_income         │
         ▲               │    │ kyc_status             │
         │               │    │ kyc_reviewed_by (FK)───┤──► users.id
         │               │    │ kyc_reviewed_at        │
         │               │    │ created_at / updated_at│
         │               │    └──────────┬─────────────┘
         │               │              │1
         │               │              │
         │               │              ▼ N
         │               │    ┌────────────────────────┐
         │               │    │      accounts          │
         │               │    ├────────────────────────┤
         │               │    │ id (PK, UUID)          │
         │               │    │ customer_id (FK)───────┤──► customers.id
         │               │    │ iban (UQ)              │
         │               │    │ balance (15,2)         │
         │               │    │ currency (TRY)         │
         │               │    │ is_active              │
         │               │    │ created_at / updated_at│
         │               │    └──────────┬─────────────┘
         │               │              │1
         │               │              │
         │               │              ▼ N
         │               │    ┌────────────────────────┐
         │               │    │      transfers         │
         │               │    ├────────────────────────┤
         │               │    │ id (PK, UUID)          │
         │               │    │ sender_account_id (FK) ┤──► accounts.id
         │               │    │ receiver_account_id(FK)┤──► accounts.id
         │               │    │ receiver_iban          │
         │               │    │ amount (15,2)          │
         │               │    │ description            │
         │               │    │ status                 │
         │               │    │ initiated_by_user_id   ┤──► users.id
         │               │    │ idempotency_key        │
         │               │    │ request_fingerprint    │
         │               │    │ created_at             │
         │               │    └────────────────────────┘
         │               │
         │               │    ┌────────────────────────┐
         │               │    │   loan_applications    │
         │               │    ├────────────────────────┤
         │               │    │ id (PK, UUID)          │
         │               │    │ customer_id (FK)───────┤──► customers.id
         │               │    │ requested_amount (15,2)│
         │               │    │ term_months            │
         │               │    │ loan_status            │
         │               │    │ ai_risk_score (1-100)  │
         │               │    │ ai_risk_level          │
         │               │    │ ai_risk_summary        │
         │               │    │ ai_recommendation      │
         │               │    │ ai_attempt_count       │
         │               │    │ ai_next_retry_at       │
         │               │    │ ai_last_error          │
         │               │    │ reviewed_by (FK)───────┤──► users.id
         │               │    │ reviewed_at            │
         │               │    │ created_at / updated_at│
         │               │    └────────────────────────┘
         │               │
         │               └────┌────────────────────────┐
         │                    │    notifications       │
         │                    ├────────────────────────┤
         │                    │ id (PK, UUID)          │
         └────────────────────│ user_id (FK)           ┤──► users.id
                              │ message                │
                              │ is_read                │
                              │ created_at             │
                              └────────────────────────┘
```

### 4.1 Zorunlu DB Index'leri ve Constraint'ler

| Index / Constraint | Tablo | Amaç |
|:---|:---|:---|
| `uq_users_email` | users | E-posta tekil olmalı |
| `uq_customers_user_id` | customers | Kullanıcı başına tek müşteri kaydı |
| `uq_customers_identity_number` | customers | TCKN tekil olmalı |
| `uq_accounts_iban` | accounts | IBAN tekil olmalı |
| `uq_active_account_per_customer` | accounts | Müşteri başına tek aktif hesap (partial unique: `WHERE is_active = true`) |
| `uq_transfers_initiator_idempotency` | transfers | İdempotency koruması (user_id + idempotency_key unique) |
| `uq_active_loan_per_customer` | loan_applications | Müşteri başına tek aktif kredi (partial unique: `WHERE loan_status IN ('PENDING','AI_REVIEWED')`) |

### 4.2 Flyway Migration Listesi

| Dosya | İçerik |
|:---|:---|
| `V1__initial_schema.sql` | Tüm ana tablolar (users, customers, accounts, transfers, loan_applications, notifications) |
| `V2__transfer_idempotency_constraints.sql` | İdempotency unique index, aktif kredi unique index, aktif hesap unique index |
| `V3__fix_char_to_varchar.sql` | `request_fingerprint` kolon tipi düzeltmesi |
| `V4__create_transactions.sql` | Hesap hareketleri (transactions) tablosu |
| `V5__add_notification_read_column.sql` | Bildirim okundu durumu (`is_read`) kolonu |
| `V999__seed_demo_data.sql` | Demo kullanıcıları (yalnızca `dev` profili) |

---

## 5. Durum Makinesi (State Machine)

### 5.1 KYC Durum Geçişleri

```
                    STAFF onaylar
  ┌────────────┐ ──────────────────► ┌──────────┐
  │ PENDING_KYC│                     │ APPROVED │ (Terminal)
  └──────┬─────┘                     └──────────┘
         │                                 ▲
         │                                 │ CustomerApprovedEvent
         │                                 │ → Account modülü hesap açar
         │
         │ STAFF reddeder
         └──────────────────────────► ┌──────────┐
                                      │ REJECTED │ (Terminal)
                                      └──────────┘
```

| Kaynak Durum | Hedef Durum | Tetikleyici | Yan Etki |
|:---|:---|:---|:---|
| PENDING_KYC | APPROVED | STAFF onay | `CustomerApprovedEvent` → otomatik hesap açma |
| PENDING_KYC | REJECTED | STAFF red | — |
| APPROVED | * | — | `409 KYC_ALREADY_FINALIZED` |
| REJECTED | * | — | `409 KYC_ALREADY_FINALIZED` |

### 5.2 Kredi Başvuru Durum Geçişleri

```
                AI başarılı                    STAFF onaylar
  ┌─────────┐ ───────────► ┌─────────────┐ ──────────────► ┌──────────┐
  │ PENDING │              │ AI_REVIEWED │                 │ APPROVED │ (Terminal)
  └────┬────┘              └──────┬──────┘                 └──────────┘
       │                         │                               ▲
       │ STAFF onaylar           │ STAFF reddeder                │ LoanApprovedEvent
       │ (AI beklemeden)         │                               │ → Bildirim
       └─────────────────────────┤
                                 │
       │ STAFF reddeder          └──────────────────────► ┌──────────┐
       │ (AI beklemeden)                                  │ REJECTED │ (Terminal)
       └─────────────────────────────────────────────────►└──────────┘
                                                                ▲
                                                                │ LoanRejectedEvent
                                                                │ → Bildirim
```

| Kaynak Durum | Hedef Durum | Tetikleyici | Ek Eylem |
|:---|:---|:---|:---|
| PENDING | AI_REVIEWED | AI başarılı assessment | Risk alanları yazılır |
| PENDING | APPROVED | STAFF onay (AI beklemeden) | `ai_next_retry_at = null`, `LoanApprovedEvent` |
| PENDING | REJECTED | STAFF red (AI beklemeden) | `ai_next_retry_at = null`, `LoanRejectedEvent` |
| AI_REVIEWED | APPROVED | STAFF onay | `LoanApprovedEvent` |
| AI_REVIEWED | REJECTED | STAFF red | `LoanRejectedEvent` |
| APPROVED/REJECTED | * | — | `409 LOAN_ALREADY_FINALIZED` |

---

## 6. İş Akış Diyagramları

### 6.1 Müşteri Kayıt ve KYC Onay Akışı

```
Müşteri                      Backend                          Personel
  │                             │                                │
  │── POST /auth/register ─────►│                                │
  │◄── 201 {id, email, role} ───│                                │
  │                             │                                │
  │── POST /auth/login ────────►│                                │
  │◄── 200 {token, role} ──────│                                │
  │                             │                                │
  │── POST /customers ─────────►│                                │
  │   {firstName, lastName,     │── KYC kaydı oluştur ──────────►│
  │    identityNumber, ...}     │   (status: PENDING_KYC)        │
  │◄── 201 {id, kycStatus} ────│                                │
  │                             │                                │
  │                             │◄── GET /customers/pending ────│
  │                             │──► 200 [{id, firstName, ...}] │
  │                             │                                │
  │                             │◄── POST /customers/{id}/approve│
  │                             │──► CustomerApprovedEvent ──────│
  │                             │    │                           │
  │                             │    ▼                           │
  │                             │  Account modülü:               │
  │                             │  Otomatik hesap açma           │
  │                             │  IBAN üretimi                  │
  │◄── Dashboard: bakiye, IBAN ─│                                │
```

### 6.2 Para Transfer Akışı

```
Müşteri                         Backend
  │                                │
  │── POST /transfers ────────────►│
  │   Header: Idempotency-Key     │
  │   {senderAccountId,           │
  │    receiverIban, amount}      │
  │                                │── 1. Idempotency kontrolü
  │                                │   ├─ Aynı key+aynı body → ilk response dön
  │                                │   ├─ Aynı key+farklı body → 409
  │                                │   └─ Yeni key → devam
  │                                │
  │                                │── 2. Alıcı IBAN çözümleme
  │                                │
  │                                │── 3. UUID sıralama (deadlock önleme)
  │                                │
  │                                │── 4. PESSIMISTIC_WRITE kilit (1. hesap)
  │                                │── 5. PESSIMISTIC_WRITE kilit (2. hesap)
  │                                │
  │                                │── 6. Bakiye kontrolü (sender ≥ amount)
  │                                │   └─ Yetersiz → 400 INSUFFICIENT_BALANCE
  │                                │
  │                                │── 7. Debit sender / Credit receiver
  │                                │── 8. Transfer kaydı oluştur
  │                                │── 9. Transaction hareketleri yaz
  │                                │── 10. COMMIT
  │                                │
  │                                │── 11. TransferCompletedEvent yayınla
  │                                │       → Notification modülü bildirim yazar
  │                                │
  │◄── 200 {id, status: COMPLETED}│
```

### 6.3 Kredi Başvuru ve AI Değerlendirme Akışı

```
Müşteri                    Backend                           Personel
  │                           │                                 │
  │── POST /loans/apply ─────►│                                 │
  │   {amount, termMonths}    │── Kredi kaydı (PENDING)         │
  │◄── 201 {id, PENDING} ────│                                 │
  │                           │                                 │
  │                           │── AI Assessment (async)         │
  │                           │   ├─ Başarılı → AI_REVIEWED     │
  │                           │   ├─ Başarısız → retry (5s)     │
  │                           │   ├─ 2. başarısız → retry (30s) │
  │                           │   └─ 3. başarısız → PENDING kal │
  │                           │                                 │
  │                           │◄── GET /loans/review-queue ─────│
  │                           │──► [{id, aiRiskScore, ...}] ───►│
  │                           │                                 │
  │                           │◄── POST /loans/{id}/approve ────│
  │                           │   ├─ PESSIMISTIC_WRITE kilit    │
  │                           │   ├─ State kontrol              │
  │                           │   ├─ APPROVED yap               │
  │                           │   └─ LoanApprovedEvent          │
  │                           │       → Bildirim oluştur        │
  │◄── Bildirim: onaylandı ──│                                 │
```

---

## 7. Event Sözleşmeleri

| Event | Payload | Tetikleyici | Dinleyici | Faz |
|:---|:---|:---|:---|:---|
| `CustomerApprovedEvent` | `{customerId: UUID, timestamp: ISO8601}` | KYC → APPROVED | Account modülü → otomatik hesap açar | AFTER_COMMIT |
| `TransferCompletedEvent` | `{transferId, senderUserId, receiverUserId, amount, timestamp}` | Transfer başarılı | Notification → bildirim oluşturur | AFTER_COMMIT |
| `LoanApprovedEvent` | `{loanId, customerId, timestamp}` | Kredi → APPROVED | Notification → bildirim oluşturur | AFTER_COMMIT |
| `LoanRejectedEvent` | `{loanId, customerId, timestamp}` | Kredi → REJECTED | Notification → bildirim oluşturur | AFTER_COMMIT |

Tüm event listener'lar `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)` ile çalışır. Transaction rollback olduğunda event tetiklenmez.

---

## 8. API Sözleşmesi

### 8.1 Genel Kurallar

- **Base path:** `/api/v1`
- **Content-Type:** `application/json`
- **Authentication:** `Authorization: Bearer <JWT>` (login ve register hariç)
- **Hata formatı:** `{"code": "ERROR_CODE", "message": "Açıklama", "timestamp": "ISO 8601"}`

### 8.2 Hata Kodları

| HTTP | Code | Açıklama |
|:---|:---|:---|
| 400 | `INSUFFICIENT_BALANCE` | Yetersiz bakiye |
| 400 | `INVALID_IDEMPOTENCY_KEY` | Geçersiz UUID formatı |
| 400 | `KYC_NOT_APPROVED` | KYC onaylı değil |
| 404 | `CUSTOMER_NOT_FOUND` | Müşteri bulunamadı |
| 404 | `ACCOUNT_NOT_FOUND` | Hesap bulunamadı |
| 404 | `LOAN_NOT_FOUND` | Kredi bulunamadı |
| 409 | `EMAIL_ALREADY_EXISTS` | E-posta zaten kayıtlı |
| 409 | `IDENTITY_NUMBER_ALREADY_EXISTS` | TCKN zaten kayıtlı |
| 409 | `IDEMPOTENCY_KEY_REUSED` | Aynı key farklı body ile kullanılmış |
| 409 | `KYC_ALREADY_FINALIZED` | KYC zaten sonuçlanmış |
| 409 | `LOAN_ALREADY_FINALIZED` | Kredi zaten sonuçlanmış |
| 409 | `ACTIVE_LOAN_APPLICATION_EXISTS` | Aktif kredi başvurusu mevcut |
| 409 | `ACTIVE_ACCOUNT_ALREADY_EXISTS` | Aktif hesap zaten mevcut |
| 400 | `TRANSFER_SELF_TRANSFER_NOT_ALLOWED` | Kendi hesabına transfer yasak |

### 8.3 Endpoint Tablosu

| # | Method | Path | Yetki | Açıklama |
|:---|:---|:---|:---|:---|
| 1 | POST | `/auth/register` | Public | Kullanıcı kaydı |
| 2 | POST | `/auth/login` | Public | Giriş, JWT döner |
| 3 | POST | `/customers` | CUSTOMER | KYC başvurusu |
| 4 | GET | `/customers/me` | CUSTOMER | Kendi profili (TCKN maskeli) |
| 5 | GET | `/customers/pending` | STAFF | Bekleyen KYC listesi |
| 6 | POST | `/customers/{id}/approve` | STAFF | KYC onayla |
| 7 | POST | `/customers/{id}/reject` | STAFF | KYC reddet |
| 8 | GET | `/accounts/my-accounts` | CUSTOMER | Kendi hesapları |
| 9 | GET | `/accounts/{id}/transactions` | CUSTOMER | Hesap hareketleri (filtre: `?type=CREDIT\|DEBIT`) |
| 10 | POST | `/transfers` | CUSTOMER | Para transferi (Header: `Idempotency-Key`) |
| 11 | POST | `/loans/apply` | CUSTOMER | Kredi başvurusu |
| 12 | GET | `/loans/my-loans` | CUSTOMER | Kendi kredi başvuruları |
| 13 | GET | `/loans/review-queue` | STAFF | Değerlendirme kuyruğu (AI_REVIEWED) |
| 14 | POST | `/loans/{id}/approve` | STAFF | Kredi onayla |
| 15 | POST | `/loans/{id}/reject` | STAFF | Kredi reddet |
| 16 | GET | `/notifications` | Authenticated | Bildirimler |
| 17 | GET | `/notifications/unread-count` | Authenticated | Okunmamış sayısı |
| 18 | POST | `/notifications/read-all` | Authenticated | Tümünü okundu işaretle |

### 8.4 Detaylı Endpoint Açıklamaları

**POST `/api/v1/auth/register`**
```
Request:  {"email": "user@test.com", "password": "securePass123"}
Response: 201 {"id": "UUID", "email": "user@test.com", "role": "CUSTOMER"}
Error:    409 EMAIL_ALREADY_EXISTS
```

**POST `/api/v1/auth/login`**
```
Request:  {"email": "user@test.com", "password": "securePass123"}
Response: 200 {"token": "jwt.token.here", "role": "CUSTOMER"}
Error:    401 Invalid credentials
```

**POST `/api/v1/customers`**
```
Request:  {"firstName": "Ege", "lastName": "Bozkurt", "identityNumber": "12345678901",
           "phoneNumber": "05551234567", "monthlyIncome": 50000}
Response: 201 {"id": "UUID", "kycStatus": "PENDING_KYC"}
Error:    409 IDENTITY_NUMBER_ALREADY_EXISTS
```

**GET `/api/v1/customers/me`**
```
Response: 200 {"id": "UUID", "firstName": "Ege", "lastName": "Bozkurt",
               "identityNumber": "123****8901", "phoneNumber": "05551234567",
               "monthlyIncome": 50000, "kycStatus": "APPROVED"}
```

**POST `/api/v1/transfers`** (Header: `Idempotency-Key: UUID`)
```
Request:  {"senderAccountId": "UUID", "receiverIban": "TR098...",
           "amount": 250.00, "description": "Kira"}
Response: 200 {"id": "UUID", "senderAccountId": "UUID", "receiverIban": "TR098...",
               "amount": 250.00, "description": "Kira", "status": "COMPLETED",
               "createdAt": "2026-08-16T10:00:00Z"}
Errors:   400 INSUFFICIENT_BALANCE, 400 TRANSFER_SELF_TRANSFER_NOT_ALLOWED,
          400 INVALID_IDEMPOTENCY_KEY, 409 IDEMPOTENCY_KEY_REUSED
```

**POST `/api/v1/loans/apply`**
```
Request:  {"requestedAmount": 50000, "termMonths": 12}
Response: 201 {"id": "UUID", "loanStatus": "PENDING", "createdAt": "..."}
Errors:   400 KYC_NOT_APPROVED, 409 ACTIVE_LOAN_APPLICATION_EXISTS
```

---

## 9. Güvenlik Mimarisi

### 9.1 Authentication Flow

```
1. Kullanıcı /auth/login → email + password
2. Backend BCrypt ile doğrulama
3. JWT token üretimi (HS256, 30 dk TTL)
4. Frontend: sessionStorage'a kaydet
5. Her API isteğinde: Authorization: Bearer <token>
6. Backend: JwtAuthenticationFilter → SecurityContext
7. 401 durumunda: sessionStorage temizle → /login
```

### 9.2 Authorization Matrisi

| Endpoint Grubu | CUSTOMER | STAFF | Public |
|:---|:---|:---|:---|
| Auth (register/login) | — | — | Evet |
| Customer (KYC başvuru, profil) | Evet (kendi verisi) | — | — |
| Customer (pending, approve/reject) | — | Evet | — |
| Account (my-accounts, transactions) | Evet (kendi verisi) | — | — |
| Transfer | Evet (kendi hesabı) | — | — |
| Loan (apply, my-loans) | Evet | — | — |
| Loan (review-queue, approve/reject) | — | Evet | — |
| Notifications | Evet | Evet | — |

### 9.3 Güvenlik Kontrolleri

| Kontrol | Uygulama |
|:---|:---|
| Parola hash'leme | BCrypt (salt rounds dahil) |
| Token imzalama | HMAC SHA-256 (`JWT_SECRET` env variable) |
| CORS | Yalnızca `http://localhost:5173` ve `http://localhost:5174` |
| Token saklama | `sessionStorage` (XSS riskini minimize eder) |
| SQL Injection | JPA parameterized queries |
| Cross-customer access | Service layer ownership check |
| TCKN maskeleme | `identityNumber` → `123****8901` (API response'da) |
| Secret yönetimi | `.env.example` ile; gerçek secret commit edilmez |

---

## 10. AI Araç ve Model Kararları

### 10.1 Geliştirme Sürecinde Kullanılan AI Araçları

| Araç | Model | Kullanım Alanı |
|:---|:---|:---|
| Claude Code (CLI) | Claude Opus 4.6 | Ana geliştirme ajanı: kodlama, refactoring, test yazma |
| Claude Code (CLI) | Claude 3.5 Sonnet | Yardımcı görevler: hızlı fix'ler, doküman düzenleme |
| İnsan Analist | — | Mimari kararlar, UI/UX tasarım, güvenlik kuralları, prompt mühendisliği |

### 10.2 Uygulama İçi AI (Kredi Risk Değerlendirmesi)

| Karar | Detay |
|:---|:---|
| **Arayüz** | `AiAssessmentClient` (provider-agnostic interface) |
| **Mevcut İmplementasyon** | `MockAiAssessmentClient` (deterministik, test edilebilir) |
| **Output Formatı** | `{riskScore: 1-100, riskLevel: LOW/MEDIUM/HIGH, summary, factors[], recommendation: AUTO_APPROVE/MANUAL_REVIEW/AUTO_REJECT}` |
| **Kısıt** | AI nihai karar veremez; yalnızca öneri üretir. STAFF nihai kararı verir. |
| **Retry Stratejisi** | Max 3 deneme. Aralıklar: 0s, 5s, 30s. `@Scheduled(fixedDelay=1000)` ile kontrol. |
| **Hata Yönetimi** | Geçersiz output → PENDING kal. Gecikmiş cevap + terminal state → sessizce at. |
| **Gelecek Entegrasyon** | Aynı arayüzü implemente eden gerçek AI sağlayıcısı (Anthropic, OpenAI vb.) eklenebilir. |

### 10.3 Uygulama İçi AI (Virtual Assistant / Chatbot)

Müşteri frontend'inde (`frontend-customer`) yer alan AI chatbot bileşeni, banka hizmetleri hakkında SSS yanıtları sunar. Mock response'lar üretir; gerçek LLM entegrasyonu kapsam dışıdır.

---

## 11. Teknik İmplementasyon Detayları

### 11.1 Transfer Idempotency Algoritması

1. `Idempotency-Key` header'ı UUID formatında doğrulanır (geçersiz → `400 INVALID_IDEMPOTENCY_KEY`)
2. Request fingerprint hesaplanır: `SHA-256(receiverIban|amount|description)`
   - `receiverIban`: boşluk kaldır, büyük harf
   - `amount`: `BigDecimal.stripTrailingZeros().toPlainString()`
   - `description`: null → boş string, trim
3. `(initiated_by_user_id, idempotency_key)` unique index kontrolü
4. Aynı key + aynı fingerprint → ilk response döner, yeni işlem olmaz
5. Aynı key + farklı fingerprint → `409 IDEMPOTENCY_KEY_REUSED`
6. Yeni key → normal transfer akışı başlar

### 11.2 Transfer Concurrency (Deadlock Önleme)

1. Sender ve receiver account UUID'leri alınır
2. UUID'ler **lexicographic olarak artan sırada** sıralanır
3. İlk hesap `PESSIMISTIC_WRITE` (`SELECT FOR UPDATE`) ile kilitlenir
4. İkinci hesap aynı şekilde kilitlenir
5. Her iki kilit alındıktan sonra bakiye kontrolü yapılır
6. Tek transaction içinde debit, credit ve transfer kaydı commit edilir

### 11.3 IBAN Üretimi

- Format: `TR` + 2 kontrol hanesi + 22 rastgele rakam = 26 karakter
- Mod-97 checksum algoritması uygulanır (ISO 7064)
- Uniqueness: DB `UNIQUE` constraint ile garanti
- `@RepeatedTest(20)` ile checksum doğrulaması test edilir
