# CoreBank — Test Senaryoları, Kabul Kriterleri ve Kalite Güvencesi

**Proje:** CoreBank (Kurumsal Bankacılık Platformu)  
**Sürüm:** v2.0-FINAL  
**Tarih:** 2026-08-16  
**Hazırlayan:** Ege Bozkurt (Sistem Analisti)  
**Değerlendirme Kriteri:** Bölüm 29.9-C — Test, Kenar Durumlar ve AI Denetimi

---

## 1. Test Stratejisi Özeti

| Katman | Araç | Kapsam | Toplam |
|:---|:---|:---|:---|
| Backend Integration Test | JUnit 5 + Testcontainers PostgreSQL | API endpoint'leri, iş kuralları, concurrency, idempotency | 36 test |
| Frontend Unit Test | Vitest + React Testing Library | Route guard, form validation, error handling, UI state | 11 test |
| Type Check | TypeScript `tsc --noEmit` | Tip güvenliği | 2 frontend |
| Production Build | Vite `build` | Build başarısı | 2 frontend |

---

## 2. Zorunlu Kabul Testi Senaryoları (19 Test)

Aşağıdaki 19 test senaryosu, PROJECT_PROMPT_FINAL (Bölüm 12) tarafından zorunlu kılınmıştır.

### 2.1 Transfer Testleri (Test 1-5)

**Kaynak:** `backend/src/test/java/com/corebank/transfer/TransferIntegrationTest.java`

| # | Senaryo | Girdi / Durum | Beklenen Sonuç | Kenar Durum |
|:---|:---|:---|:---|:---|
| T-01 | Idempotent tekrar gönderim | Aynı kullanıcı, aynı idempotency key, aynı body, 2 istek | Yalnız 1 transfer oluşur; bakiye 1 kez hareket eder; 2. response = 1. response | Ağ kesintisi sonrası retry |
| T-02 | Idempotency key kötüye kullanımı | Aynı kullanıcı, aynı idempotency key, farklı body | `409 IDEMPOTENCY_KEY_REUSED` döner; bakiye hareketi olmaz | Key'i başka parametrelerle yeniden kullanma |
| T-03 | Eşzamanlı aynı key | 2 thread aynı anda aynı key + aynı body | Yalnız biri transfer yaratır; toplam bakiye korunur | Race condition |
| T-04 | Eşzamanlı farklı transfer, yetersiz bakiye | Aynı gönderici, 2 farklı transfer, toplam bakiye yetersiz | En fazla uygun olanı başarılı olur; bakiye negatif olmaz | Concurrent balance drain |
| T-05 | Ters yönlü eşzamanlı transfer (deadlock testi) | A→B ve B→A aynı anda | Deadlock oluşmaz veya transaction kontrollü sonuçlanır; toplam bakiye korunur | Deterministik UUID kilit sırası |

### 2.2 Loan Testleri (Test 6-9)

**Kaynak:** `backend/src/test/java/com/corebank/loan/LoanIntegrationTest.java`

| # | Senaryo | Girdi / Durum | Beklenen Sonuç | Kenar Durum |
|:---|:---|:---|:---|:---|
| T-06 | Terminal state koruması | APPROVED veya REJECTED loan için approve/reject çağrısı | `409 LOAN_ALREADY_FINALIZED` döner | İdempotent karar |
| T-07 | PENDING loan doğrudan onay | PENDING loan + STAFF approve | Başarılı; `ai_next_retry_at = null` yapılır | AI beklemeden karar |
| T-08 | Eşzamanlı approve/reject | Aynı AI_REVIEWED loan için 2 thread: approve + reject | Yalnız biri state'i değiştirir; diğeri 409 alır | PESSIMISTIC_WRITE kilit |
| T-09 | Müşteri başına aktif kredi sınırı | Aynı müşteri, eşzamanlı 2 kredi başvurusu | Yalnız biri oluşur; DB unique index ikinci kaydı engeller | Partial unique index |

### 2.3 AI Testleri (Test 10-13)

**Kaynak:** `backend/src/test/java/com/corebank/loan/AiAssessmentIntegrationTest.java`

| # | Senaryo | Girdi / Durum | Beklenen Sonuç | Kenar Durum |
|:---|:---|:---|:---|:---|
| T-10 | AI geçersiz output | AI, şema dışı veya aralık dışı değer üretir | Loan `PENDING` kalır; `AI_REVIEWED` olmaz | Halüsinasyon koruması |
| T-11 | AI retry başarısı (3. deneme) | İlk 2 deneme başarısız, 3. başarılı | Retry aralıkları doğru (5s, 30s); yalnız geçerli son assessment yazılır | Exponential backoff |
| T-12 | AI 3 deneme başarısız | 3 AI denemesi de başarısız | Loan `PENDING`, `ai_attempt_count = 3`, `ai_next_retry_at = null` | Retry tükenme |
| T-13 | Gecikmiş AI cevabı | Loan terminal state (APPROVED/REJECTED) iken gecikmiş AI cevabı gelir | State değişmez; AI sonucu sessizce atılır | Race condition AI vs STAFF |

### 2.4 Yetkilendirme Testleri (Test 14-15)

**Kaynak:** `backend/src/test/java/com/corebank/auth/AuthorizationIntegrationTest.java`

| # | Senaryo | Girdi / Durum | Beklenen Sonuç | Kenar Durum |
|:---|:---|:---|:---|:---|
| T-14 | Cross-customer erişim engeli | CUSTOMER başka müşterinin account, loan kaydına erişim dener | `403 Forbidden` veya boş liste döner | Horizontal privilege escalation |
| T-15 | STAFF endpoint koruması | CUSTOMER kullanıcı review queue, KYC approve/reject, loan karar endpoint'lerine istek atar | `403 Forbidden` döner | Vertical privilege escalation |

### 2.5 Frontend Testleri (Test 16-19)

| # | Senaryo | Kaynak Dosya | Beklenen Sonuç |
|:---|:---|:---|:---|
| T-16 | Role-based route guard | `frontend-customer/src/test/RouteGuard.test.tsx`, `frontend-staff/src/test/RouteGuard.test.tsx` | Doğru role yönlendirmesi: CUSTOMER → dashboard, STAFF → staff/kyc; yetkisiz → login |
| T-17 | Transfer formu idempotency key + çift submit engeli | `frontend-customer/src/test/TransferForm.test.tsx` | UUID idempotency key üretilir; loading state'de submit butonu devre dışı |
| T-18 | API 409 hata mesajı gösterimi | `frontend-customer/src/test/ApiError.test.tsx` | API'den gelen hata mesajı kullanıcıya gösterilir |
| T-19 | Staff loan queue filtreleme | `frontend-staff/src/test/StaffLoanQueue.test.tsx` | Yalnızca `AI_REVIEWED` başvurular gösterilir; boş kuyrukta "Onay bekleyen kredi başvurusu bulunmamaktadır." mesajı |

---

## 3. Kenar Durumlar ve Negatif Senaryolar

### 3.1 Transfer Modülü

| # | Kenar Durum | Beklenen Davranış | Test Durumu |
|:---|:---|:---|:---|
| KD-T01 | Geçersiz UUID formatında Idempotency-Key | `400 INVALID_IDEMPOTENCY_KEY` | Kapsam dahili |
| KD-T02 | Alıcı IBAN sistemde kayıtlı değil | `404 ACCOUNT_NOT_FOUND` | Kapsam dahili |
| KD-T03 | Transfer tutarı 0 veya negatif | Jakarta Validation hatası (400) | Kapsam dahili |
| KD-T04 | Transfer tutarı bakiyeye tam eşit | Transfer başarılı; bakiye 0.00 olur | Kapsam dahili |
| KD-T05 | Idempotency-Key header eksik | `400 INVALID_IDEMPOTENCY_KEY` | Kapsam dahili |
| KD-T06 | 3+ eşzamanlı transfer aynı gönderici | Kilit sırası ile sıralı işlenir; bakiye negatif olmaz | Kapsam dahili |

### 3.2 Loan Modülü

| # | Kenar Durum | Beklenen Davranış | Test Durumu |
|:---|:---|:---|:---|
| KD-L01 | KYC onayı olmayan müşteri kredi başvurusu | `400 KYC_NOT_APPROVED` | Kapsam dahili |
| KD-L02 | AI risk skoru 0 veya 101 | Geçersiz output, loan PENDING kalır | Test T-10 |
| KD-L03 | AI riskLevel geçersiz değer (ör: "VERY_HIGH") | Geçersiz output, loan PENDING kalır | Test T-10 |
| KD-L04 | STAFF, PENDING loan'ı onaylarken AI aynı anda sonuç yazıyor | PESSIMISTIC_WRITE kilit; STAFF öncelikli (terminal state) | Test T-13 |
| KD-L05 | Müşteri kredi başvurusu yapar, başka müşterinin loan'ını sorgular | Boş liste döner (ownership check) | Test T-14 |

### 3.3 KYC Modülü

| # | Kenar Durum | Beklenen Davranış | Test Durumu |
|:---|:---|:---|:---|
| KD-K01 | TCKN 10 veya 12 hane | Validation hatası (400) | Kapsam dahili |
| KD-K02 | Aynı TCKN ile ikinci başvuru | `409 IDENTITY_NUMBER_ALREADY_EXISTS` | Kapsam dahili |
| KD-K03 | REJECTED müşteri tekrar onaylanmaya çalışılır | `409 KYC_ALREADY_FINALIZED` | Kapsam dahili |
| KD-K04 | Müşteri kendi profilini sorgular, başka müşterinin profilini sorgulayamaz | Yalnızca `/customers/me` erişilebilir | Kapsam dahili |

### 3.4 Auth Modülü

| # | Kenar Durum | Beklenen Davranış | Test Durumu |
|:---|:---|:---|:---|
| KD-A01 | Token süresi dolmuş (30 dk) | `401 Unauthorized`; frontend login'e yönlendirir | Kapsam dahili |
| KD-A02 | Geçersiz/manipüle edilmiş JWT | `401 Unauthorized` | Kapsam dahili |
| KD-A03 | E-posta olmadan kayıt | Validation hatası (400) | Kapsam dahili |

---

## 4. AI Denetim Raporu

### 4.1 AI Kullanım Özeti

| Boyut | Detay |
|:---|:---|
| **AI Rolü** | Geliştirme ortağı; AI önerilerde bulunmuş, insan analist değerlendirip yönlendirmiştir. Mimari ve tasarım kararları insan tarafından verilmiştir |
| **Kullanılan Modeller** | Claude Opus 4.6 (ana geliştirme), Claude 3.5 Sonnet (yardımcı), Gemini/GPT (çapraz doğrulama ve bağımsız denetim) |
| **Prompt Stratejisi** | Context Engineering: Katı teknik sözleşme (PROJECT_PROMPT_FINAL.md) ile halüsinasyon önleme |
| **İterasyon Döngüsü** | Prompt → Output → İnsan Review → Geri Bildirim → Düzeltme |
| **Toplam Faz Sayısı** | 4 ana faz (Temel MVP → Mimari Split → UI Dönüşümü → Enterprise Fazlar) |

### 4.2 AI Kontrol Noktaları

| # | Kontrol | Sonuç | Açıklama |
|:---|:---|:---|:---|
| 1 | AI kendi başına mimari karar almış mı? | Hayır | Tüm mimari kararlar (frontend split, 3 sütun layout, event-driven) insan tarafından dikte edilmiştir |
| 2 | AI sözleşme dışı tablo/kolon eklemiş mi? | Hayır | `transactions` tablosu ve `is_read` kolonu kapsam genişletmesi olarak insan onayı ile eklenmiştir |
| 3 | AI güvenlik açığı üretmiş mi? | Hayır | CORS, JWT, BCrypt, ownership check, PESSIMISTIC_WRITE tüm kontroller yerinde |
| 4 | AI nihai kredi kararı verme yetkisi var mı? | Hayır | Mock client yalnızca risk skoru ve öneri üretir; `APPROVED`/`REJECTED` yalnızca STAFF |
| 5 | AI halüsinasyon yapmış mı? | Kısmen | Başlangıçta tek frontend üretmişti; insan müdahalesi ile frontend split yapılmıştır |
| 6 | AI testleri manipüle etmiş mi? | Hayır | Tüm testler gerçek PostgreSQL (Testcontainers) ile çalışır; sahte mock yok |

### 4.3 Sözleşme-Kod Çelişkileri ve Sapma Belgeleme

| # | Kural | Sapma | Gerekçe | Onay |
|:---|:---|:---|:---|:---|
| 1 | Kural 10: "Notification modülünün REST endpoint'i ve frontend sayfası yoktur" | NotificationController ve NotificationBell eklendi | UX iyileştirmesi: kullanıcının bildirimleri görebilmesi için zorunlu | İnsan analisti tarafından bilinçli kapsam genişletmesi |
| 2 | Kural 1: "Tanımlanmış tablolar dışında yeni tablo oluşturulamaz" | `transactions` tablosu eklendi (V4 migration) | Hesap hareketleri (ledger) için zorunlu | Kapsam genişletmesi |
| 3 | Kural 2: "Tanımlanmış kolonlar dışında yeni kolon eklenemez" | `notifications.is_read` kolonu eklendi (V5 migration) | Okundu/okunmadı durumu takibi için zorunlu | Kapsam genişletmesi |

---

## 5. Hata Kayıt Şablonu

Aşağıdaki şablon, proje süresince tespit edilen hataları kaydetmek için kullanılmıştır:

### Şablon

```
HK-[Numara]
─────────────────────────────────────
Başlık:       [Kısa, açıklayıcı başlık]
Modül:        [Auth | Customer | Account | Transfer | Loan | Notification | Frontend]
Severity:     [Critical | Major | Minor | Trivial]
Priority:     [P0 | P1 | P2 | P3]
Durum:        [Açık | Çözüldü | Kapatıldı]
Açıklama:     [Hatanın detaylı açıklaması]
Adımlar:      [Hatayı reproduce etme adımları]
Beklenen:     [Beklenen davranış]
Gerçekleşen:  [Gerçekleşen davranış]
Çözüm:        [Uygulanan düzeltme]
Tarih:        [Tespit/çözüm tarihi]
```

### Kayıt Altına Alınan Hatalar

| # | Başlık | Modül | Severity | Priority | Durum | Çözüm |
|:---|:---|:---|:---|:---|:---|:---|
| HK-01 | IbanGenerationTest paket erişim hatası | Account | Major | P0 | Çözüldü | Test sınıfı `com.corebank.account.application` paketine taşındı |
| HK-02 | Frontend test Türkçe karakter uyumsuzluğu | Frontend | Minor | P1 | Çözüldü | ASCII → Türkçe karakter düzeltmesi (`Alici` → `Alıcı`) |
| HK-03 | npm/npx PATH sorunu (Windows) | Altyapı | Minor | P1 | Çözüldü | `$env:PATH` ile Node.js dizini eklendi |
| HK-04 | Transfer select ok pozisyonu | Frontend | Trivial | P2 | Çözüldü | `pr-10` padding eklendi |
| HK-05 | Arka plan renk tutarsızlığı | Frontend | Minor | P2 | Çözüldü | `index.css` body gradient birleştirildi |
| HK-06 | Arama çubuğu gereksiz | Frontend | Minor | P2 | Çözüldü | Layout'tan kaldırıldı |
| HK-07 | Telefon numarası uzunluk kontrolü eksik | Frontend | Minor | P1 | Çözüldü | Zod `max(11)` + `maxLength={11}` eklendi |

---

## 6. Severity ve Priority Matrisi

### 6.1 Severity (Ciddiyeti) Tanımları

| Seviye | Tanım | Örnek |
|:---|:---|:---|
| **Critical** | Sistem çökmesi, veri kaybı, güvenlik açığı | Bakiye negatife düşme, yetkilendirme bypass |
| **Major** | Temel fonksiyonellik çalışmıyor | Test derleme hatası, API 500 hatası |
| **Minor** | Fonksiyonellik çalışıyor ama UX sorunu var | Türkçe karakter hatası, UI pozisyon sorunu |
| **Trivial** | Kozmetik sorun, işlevselliği etkilemiyor | Select ok pozisyonu, renk tercihi |

### 6.2 Priority (Öncelik) Tanımları

| Seviye | Tanım | SLA |
|:---|:---|:---|
| **P0 — Blocker** | Demo/teslim engelleyen | Anında düzeltilmeli |
| **P1 — Yüksek** | Kullanıcı deneyimini olumsuz etkileyen | Aynı sprint içinde düzeltilmeli |
| **P2 — Orta** | Geliştirme sürecinde fark edilen iyileştirme | Uygun zamanda düzeltilmeli |
| **P3 — Düşük** | Gelecek sürümde değerlendirilebilir | Backlog |

### 6.3 Severity-Priority Karar Matrisi

|  | P0 (Blocker) | P1 (Yüksek) | P2 (Orta) | P3 (Düşük) |
|:---|:---|:---|:---|:---|
| **Critical** | Anında müdahale | 4 saat içinde | — | — |
| **Major** | Gün içinde | Sprint içinde | Planlı | — |
| **Minor** | — | Sprint içinde | Uygun zamanda | Backlog |
| **Trivial** | — | — | Uygun zamanda | Backlog |

---

## 7. Test Sonuçları Özeti

### 7.1 Backend Test Sonuçları

```
Tests run: 36, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS

Test Sınıfları:
├── TransferIntegrationTest        — 14 test (idempotency, concurrency, deadlock)
├── LoanIntegrationTest            — 8 test (state machine, concurrent decisions)
├── AiAssessmentIntegrationTest    — 7 test (invalid output, retry, late response)
├── AuthorizationIntegrationTest   — 5 test (cross-customer, staff-only)
└── IbanGenerationTest             — 2 test (mod-97 checksum, uniqueness)
```

### 7.2 Frontend Test Sonuçları

```
frontend-customer: 7 tests passed
├── RouteGuard.test.tsx            — 3 test
├── TransferForm.test.tsx          — 2 test
└── ApiError.test.tsx              — 2 test

frontend-staff: 4 tests passed
├── RouteGuard.test.tsx            — 3 test
└── StaffLoanQueue.test.tsx        — 1 test

Toplam: 11 test passed, 0 failed
```

### 7.3 Build Doğrulama

| Kontrol | frontend-customer | frontend-staff |
|:---|:---|:---|
| `tsc --noEmit` (type check) | PASSED | PASSED |
| `vitest run` (testler) | PASSED | PASSED |
| `vite build` (production build) | PASSED | PASSED |
