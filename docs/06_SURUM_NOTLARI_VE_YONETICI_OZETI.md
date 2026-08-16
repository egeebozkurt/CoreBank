# CoreBank — Yönetici Özeti, Sürüm Notları ve Risk/Uyum Listesi

**Proje:** CoreBank (Kurumsal Bankacılık Platformu)  
**Sürüm:** v2.0-FINAL  
**Tarih:** 2026-08-16  
**Hazırlayan:** Ege Bozkurt (Sistem Analisti)  
**Değerlendirme Kriteri:** Bölüm 29.9-D, 29.9-E — Yönetici Özeti, Risk ve Uyum

---

## BÖLÜM 1: YÖNETİCİ ÖZETİ (Tek Sayfa)

### Proje Kimliği

| Alan | Değer |
|:---|:---|
| Proje Adı | CoreBank — Kurumsal Bankacılık Platformu |
| Sürüm | v2.0-FINAL |
| Geliştirme Süresi | 3 gün (AI destekli hızlandırılmış geliştirme) |
| Ekip | 1 Sistem Analisti (Human-in-the-Loop) + AI Ajanları (Claude Opus 4.6) |
| Mimari | Modular Monolith (Spring Boot 3.3.2 + React 19) |
| Veritabanı | PostgreSQL 16 (Docker) |

### Problem ve Çözüm

**Problem:** Geleneksel bankacılık operasyonlarında manuel KYC süreçleri, eşzamanlılık riskleri ve insan hatası kaynaklı çift para çekimi/onay sorunları.

**Çözüm:** CoreBank; event-driven mimari, AI destekli risk değerlendirmesi, idempotent para transferi ve deterministik kilit sıralaması ile bu sorunları çözen modern bir web bankacılık platformudur.

### Temel Metrikler

| Metrik | Değer |
|:---|:---|
| Backend Modül Sayısı | 7 (Auth, Customer, Account, Transfer, Loan, Notification, Analytics) |
| API Endpoint Sayısı | 18 |
| Backend Test Sayısı | 36 (tamamı geçiyor) |
| Frontend Test Sayısı | 11 (tamamı geçiyor) |
| Flyway Migration Sayısı | 6 |
| Frontend Uygulama Sayısı | 2 (Müşteri B2C + Personel B2E) |
| Güvenlik Kontrolleri | JWT, BCrypt, CORS, ownership check, PESSIMISTIC_WRITE |
| Eşzamanlılık Güvenliği | Deadlock-free transfer, idempotent API |

### Kritik İş Değeri

1. **Finansal Bütünlük:** Idempotency key + SHA-256 fingerprint ile çift para çekimi %100 engellenir.
2. **AI-İnsan Yetki Ayrımı:** AI kredi risk skoru üretir; onay/red kararı yalnızca personele aittir (etik AI uyumu).
3. **Eşzamanlılık Güvenliği:** Deterministik UUID kilit sıralaması ile deadlock oluşmaz.
4. **Modüler Ölçeklenebilirlik:** Paket bazlı izolasyon sayesinde herhangi bir modül bağımsız mikroservise dönüştürülebilir.
5. **Kanal İzolasyonu:** Müşteri (B2C) ve Personel (B2E) uygulamaları ayrı React projeleri olarak güvenlik izolasyonu sağlar.

### Proje Durumu

| Kategori | Durum |
|:---|:---|
| Çalışan Ürün | Tam fonksiyonel; tüm akışlar demo-ready |
| Test Kapsamı | 47 test (36 backend + 11 frontend) tamamı geçiyor |
| Dokümantasyon | 6 profesyonel doküman hazır |
| AI Kullanım Olgunluğu | Context Engineering + Human-in-the-Loop |
| Bilinen Kısıtlar | Kapsam Dışı bölümünde belgelenmiştir |

---

## BÖLÜM 2: SÜRÜM NOTLARI

### v2.0-FINAL (2026-08-16) — Mevcut Sürüm

#### Yeni Özellikler
- **Frontend Mimari Ayrımı:** Tek frontend → `frontend-customer` (B2C, port 5173) + `frontend-staff` (B2E, port 5174)
- **3 Sütunlu Dashboard Layout:** Hesaplar + Krediler | Hareketler | AI Asistan
- **Bildirim Sistemi:** NotificationController REST API + NotificationBell UI bileşeni + okunmamış sayacı
- **Hesap Hareketleri (Ledger):** Gelen/Giden/Tümü filtreleme ile transaction listesi
- **AI Virtual Assistant:** Müşteri chatbot bileşeni (mock)
- **Personel Analytics:** Toplam müşteri, hesap, kredi istatistikleri

#### Teknik İyileştirmeler
- IBAN üretiminde mod-97 checksum doğrulaması (ISO 7064)
- Telefon numarası uzunluk doğrulaması (Zod max(11) + HTML maxLength)
- Transfer select dropdown ok pozisyonu düzeltmesi (pr-10)
- Arka plan renk birleştirme (mat turuncu gradient: #C06520 → #D47A30 → #E09545)
- Gereksiz arama çubuğu kaldırıldı
- `is_read` kolonu ile bildirim okundu durumu takibi

#### Sözleşme Sapmaları (Bilinçli Kapsam Genişletmeleri)
- Kural 10: Notification modülüne REST endpoint ve frontend bileşeni eklendi (UX zorunluluğu)
- `transactions` tablosu eklendi (hesap hareketleri görüntüleme)
- `notifications.is_read` kolonu eklendi (okundu/okunmadı durumu)

Tüm sapmalar insan analisti tarafından onaylanmış ve belgelenmiştir.

---

### v1.0 (İlk Sürüm) — Temel MVP

#### Özellikler
- JWT tabanlı kimlik doğrulama ve rol bazlı yetkilendirme (CUSTOMER/STAFF)
- KYC müşteri başvuru ve personel onay/red sistemi
- Event-driven otomatik hesap açma (CustomerApprovedEvent → Account)
- IBAN bazlı para transferi
  - Idempotency koruması (UUID key + SHA-256 fingerprint)
  - Eşzamanlılık güvenliği (PESSIMISTIC_WRITE + deterministik kilit sırası)
- AI destekli kredi risk değerlendirmesi
  - Mock AiAssessmentClient (provider-agnostic interface)
  - Otomatik retry (max 3, aralıklar: 5s, 30s)
  - Terminal state koruması (gecikmiş AI cevabı sessizce atılır)
- Event-driven bildirim altyapısı (backend-only, @TransactionalEventListener)
- 15 backend integration test, 8 frontend test
- Flyway migration ile şema yönetimi
- Demo seed data (3 kullanıcı)

---

## BÖLÜM 3: RİSK VE UYUM LİSTESİ

### 3.1 Teknik Riskler

| # | Risk | Olasılık | Etki | Mevcut Önlem | Kalan Risk |
|:---|:---|:---|:---|:---|:---|
| R-01 | Çift para çekimi (double spending) | Düşük | Kritik | Idempotency key + SHA-256 fingerprint + DB unique index | Minimal |
| R-02 | Deadlock (eşzamanlı transfer) | Düşük | Yüksek | Deterministik UUID sıralama ile kilit alma | Minimal |
| R-03 | Yetkisiz veri erişimi (cross-customer) | Düşük | Kritik | Service layer ownership check + Spring Security | Minimal |
| R-04 | JWT token ele geçirme | Orta | Yüksek | sessionStorage (XSS'e kısmen dirençli), 30 dk TTL | Orta — 2FA ile azaltılabilir |
| R-05 | Brute-force saldırısı | Orta | Orta | Mevcut önlem yok (kapsam dışı) | Yüksek — Rate limiting gerekli |
| R-06 | AI halüsinasyonu (geçersiz risk skoru) | Düşük | Orta | Şema ve aralık doğrulaması; geçersiz output PENDING bırakılır | Düşük |
| R-07 | AI'ın nihai kredi kararı vermesi | Yok | Kritik | Mimari olarak engellenmiş; yalnızca STAFF onaylayabilir | Yok |
| R-08 | Veritabanı bağlantı kaybı | Düşük | Yüksek | Docker Compose ile yönetilen PostgreSQL | Düşük |
| R-09 | Tek sunucu kesintisi (single point of failure) | Orta | Yüksek | MVP kısıtı; üretim ortamında load balancer gerekli | Yüksek — üretim için |
| R-10 | Pagination eksikliğinde performans | Düşük | Orta | MVP veri hacmi düşük; ileride eklenmeli | Orta — veri artışıyla |

### 3.2 İş Riskleri

| # | Risk | Olasılık | Etki | Mevcut Önlem | Kalan Risk |
|:---|:---|:---|:---|:---|:---|
| R-11 | Döviz kuru desteği eksikliği | — | — | Kapsam dışı (yalnızca TRY) | Bilinen kısıt |
| R-12 | Gerçek AI sağlayıcısı entegrasyonu | — | — | AiAssessmentClient arayüzü hazır; plug-and-play | Düşük |
| R-13 | Üretim ortamına deploy hazırlığı | — | — | Docker Compose ile geliştirme ortamı; production config gerekli | Orta |

### 3.3 Uyum Kontrolleri

| # | Uyum Alanı | Durum | Açıklama |
|:---|:---|:---|:---|
| U-01 | Parola güvenliği | Uyumlu | BCrypt hash; düz metin saklanmaz |
| U-02 | TCKN maskeleme | Uyumlu | API response'da `123****8901` formatında maskeli |
| U-03 | Secret yönetimi | Uyumlu | `.env.example` ile; gerçek secret commit edilmez |
| U-04 | CORS politikası | Uyumlu | Yalnızca tanımlı origin'ler kabul edilir |
| U-05 | SQL Injection koruması | Uyumlu | JPA parameterized queries |
| U-06 | XSS koruması | Kısmen uyumlu | React DOM escaping; CSP header eklenmemiş |
| U-07 | Denetlenebilirlik (audit trail) | Uyumlu | `reviewed_by`, `reviewed_at`, `created_at` alanları |
| U-08 | AI etik uyumu | Uyumlu | AI nihai karar vermez; yalnızca risk skoru ve öneri üretir |
| U-09 | Veri bütünlüğü | Uyumlu | ACID transaction'lar, PESSIMISTIC_WRITE kilit |
| U-10 | Token güvenliği | Uyumlu | HS256 imzalı JWT, 30 dk TTL, sessionStorage |

### 3.4 Risk Azaltma Önerileri (Gelecek Sürümler)

| # | Öneri | Hedef Risk | Öncelik |
|:---|:---|:---|:---|
| 1 | 2FA (İki Faktörlü Doğrulama) entegrasyonu | R-04 (token ele geçirme) | Yüksek |
| 2 | Rate limiting / Brute-force koruması | R-05 (brute-force) | Yüksek |
| 3 | CSP (Content Security Policy) header | U-06 (XSS) | Orta |
| 4 | Refresh token mekanizması | R-04 (oturum yönetimi) | Orta |
| 5 | Pagination (sayfalama) | R-10 (performans) | Orta |
| 6 | Gerçek AI sağlayıcısı entegrasyonu | R-12 (AI) | Düşük (MVP sonrası) |
| 7 | Kubernetes / container orchestration | R-09 (tek sunucu) | Düşük (üretim aşaması) |
| 8 | E-posta / SMS bildirim entegrasyonu | UX iyileştirmesi | Düşük |
| 9 | Detaylı audit log sistemi | Denetlenebilirlik | Düşük |
| 10 | OpenAPI / Swagger UI | Geliştirici deneyimi | Düşük |

---

## BÖLÜM 4: DEĞERLENDİRME KRİTERLERİ EŞLEŞTİRME

| Kriter (Bölüm 29.12) | Ağırlık | CoreBank Karşılığı | Durum |
|:---|:---|:---|:---|
| **Çalışan Ürün** | %25 | Demo-ready uygulama; tüm akışlar hatasız çalışıyor | Tam |
| **Analiz Kalitesi** | %20 | 01_ANALIZ_DOKUMANI: 7 kullanıcı hikayesi, 30+ kabul kriteri, 19 iş kuralı, alan sözlüğü | Tam |
| **Dokümantasyon** | %20 | 6 profesyonel doküman: Analiz, Teknik, Kullanım Kılavuzu, AI Günlüğü, Test, Yönetici Özeti | Tam |
| **AI Kullanım Olgunluğu** | %20 | Context Engineering, prompt kütüphanesi, denetim raporu, sapma belgeleme | Tam |
| **Güvenlik ve Test** | %15 | 47 test (36 backend + 11 frontend), OWASP kontrolleri, risk matrisi | Tam |

---

## BÖLÜM 5: TESLİMAT KONTROL LİSTESİ

| # | Teslim Maddesi | Dosya / Konum | Durum |
|:---|:---|:---|:---|
| 1 | Analiz Dokümanı | `docs/01_ANALIZ_DOKUMANI.md` | Tamamlandı |
| 2 | Teknik Doküman | `docs/02_TEKNIK_DOKUMAN.md` | Tamamlandı |
| 3 | Kullanım Kılavuzu | `docs/03_KULLANIM_KILAVUZU.md` | Tamamlandı |
| 4 | AI Çalışma Günlüğü ve Prompt Kütüphanesi | `docs/04_AI_CALISMA_GUNLUGU_VE_PROMPT_KUTUPHANESI.md` | Tamamlandı |
| 5 | Test ve Kabul Senaryoları | `docs/05_TEST_VE_KABUL_SENARYOLARI.md` | Tamamlandı |
| 6 | Yönetici Özeti ve Risk Listesi | `docs/06_SURUM_NOTLARI_VE_YONETICI_OZETI.md` | Tamamlandı |
| 7 | README (Kurulum + Demo) | `README.md` | Tamamlandı |
| 8 | Backend Testleri | 36 test geçiyor | Tamamlandı |
| 9 | Frontend Testleri | 11 test geçiyor | Tamamlandı |
| 10 | Production Build | frontend-customer + frontend-staff | Tamamlandı |
| 11 | Demo | 5 dakikalık canlı sunum (kullanıcı tarafından) | Hazır |
