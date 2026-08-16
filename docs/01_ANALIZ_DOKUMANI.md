# CoreBank — Analiz Dokümanı

**Proje:** CoreBank (Kurumsal Bankacılık Platformu)  
**Sürüm:** v2.0-FINAL  
**Tarih:** 2026-08-16  
**Hazırlayan:** Ege Bozkurt (Sistem Analisti)  
**Değerlendirme Kriteri:** Bölüm 29.9-A — Gereksinim Analizi ve Kapsam

---

## 1. Problem Tanımı

Geleneksel bankacılık operasyonlarında müşteri KYC (Müşterini Tanı) süreçleri, para transferleri ve kredi değerlendirmeleri büyük ölçüde manuel iş gücüne bağlıdır. Bu durum:

- **İşlem gecikmelerine** (KYC onay süreçlerinin günler alması),
- **İnsan hatalarına** (çift para çekimi, tutarsız bakiye),
- **Ölçeklenebilirlik sorunlarına** (artan müşteri hacmi ile orantılı personel ihtiyacı),
- **Güvenlik risklerine** (yetkisiz erişim, cross-customer veri sızıntısı)

yol açmaktadır.

**CoreBank**, bu sorunları çözmek üzere tasarlanmış, AI destekli kredi risk değerlendirmesi, event-driven bildirim altyapısı ve eşzamanlılık güvenliği (concurrency safety) sağlayan modern bir web bankacılık platformudur.

---

## 2. Hedef Kullanıcılar (Personalar)

| Persona | Açıklama | Temel İhtiyaçlar |
|:---|:---|:---|
| **Müşteri (CUSTOMER)** | Banka hizmetlerini dijital kanaldan kullanan bireysel müşteri | Hesap görüntüleme, para transferi, kredi başvurusu, bildirim takibi |
| **Banka Personeli (STAFF)** | KYC onay ve kredi karar süreçlerini yürüten banka çalışanı | Müşteri başvuru yönetimi, AI destekli kredi değerlendirmesi, onay/red işlemleri |

---

## 3. Kapsam (Scope)

### 3.1 Kapsam İçi

| Modül | Fonksiyon | Öncelik |
|:---|:---|:---|
| **Auth** | Kullanıcı kaydı, JWT tabanlı giriş, rol bazlı yetkilendirme | P0 — Kritik |
| **Customer / KYC** | Müşteri bilgi girişi, KYC başvuru yönetimi, personel onay/red | P0 — Kritik |
| **Account** | Otomatik hesap açma (KYC onayı sonrası), IBAN üretimi, bakiye takibi | P0 — Kritik |
| **Transfer** | IBAN bazlı para transferi, idempotency koruması, eşzamanlılık güvenliği | P0 — Kritik |
| **Loan** | Kredi başvurusu, AI risk değerlendirmesi (mock), personel nihai karar | P0 — Kritik |
| **Notification** | Event-driven bildirim oluşturma, okunmamış bildirim sayacı | P1 — Yüksek (*) |
| **Analytics** | Personel dashboard istatistikleri (toplam müşteri, hesap, kredi) | P2 — Orta |
| **Virtual Assistant** | Müşteri frontend'inde AI chatbot (SSS yanıtlama) | P2 — Orta |

> **(*) Notification modülü köken notu:** PROJECT_PROMPT_FINAL (Kural 10) orijinal sürümünde bildirim modülü yalnızca backend event listener olarak tanımlanmış, REST endpoint ve frontend bileşeni kapsam dışı bırakılmıştır. Bu analiz dokümanı ise ürün vizyonu perspektifinden bildirim modülünü kullanıcıya değer katan P1 öncelikli bir özellik olarak planlamıştır. v2.0 kapsamında bu vizyon, insan analisti tarafından onaylanmış bilinçli bir kapsam genişletmesi olarak gerçekleştirilmiştir. Detaylı sapma belgeleme için bkz. `04_AI_CALISMA_GUNLUGU_VE_PROMPT_KUTUPHANESI.md`, Bölüm 3.

### 3.2 Kapsam Dışı

| Özellik | Kapsam Dışı Bırakılma Gerekçesi |
|:---|:---|
| 2FA (İki Faktörlü Doğrulama) | MVP kapsamında JWT tek faktörlü yetkilendirme yeterli görülmüştür |
| WebSocket / SSE Gerçek Zamanlı Bildirim | Polling (React Query `refetchInterval`) ile yeterli UX sağlanmaktadır |
| Çoklu Para Birimi / Döviz Kuru | Tüm işlemler TRY bazında yürütülmektedir |
| Sayfalama (Pagination) | Veri hacmi MVP kapsamında sayfalamasız yönetilebilir seviyededir |
| Gelişmiş Rate Limiting / Brute-Force Koruması | API düzeyinde istek sınırlaması kapsam dışıdır |
| Redis / Kafka / Mikroservis | Modular Monolith mimarisi tercih edilmiştir |
| Refresh Token | Access token (30 dk) ile oturum yönetimi yeterli görülmüştür |
| OpenAPI / Swagger UI | API sözleşmesi doküman bazında tanımlanmıştır |

---

## 4. Varsayımlar ve Kısıtlar

### 4.1 Varsayımlar

| # | Varsayım |
|:---|:---|
| V1 | Uygulama tek bir coğrafi bölgede (Türkiye) çalışacaktır; tüm para birimleri TRY'dir. |
| V2 | AI risk değerlendirmesi bu aşamada mock (simülasyon) olarak çalışır; gerçek AI sağlayıcısı ileride `AiAssessmentClient` arayüzü üzerinden entegre edilecektir. |
| V3 | Kullanıcılar modern bir tarayıcıda (Chrome, Firefox, Edge) uygulamayı kullanacaktır. |
| V4 | PostgreSQL veritabanı Docker üzerinde çalıştırılacaktır. |
| V5 | Demo ortamında 3 seed kullanıcı yeterlidir (staff, onaylı müşteri, bekleyen müşteri). |

### 4.2 Kısıtlar

| # | Kısıt | Etki |
|:---|:---|:---|
| K1 | 3 günlük geliştirme süresi | Kapsam MVP ile sınırlandırılmıştır |
| K2 | Dış AI API kullanılamaz | Mock client ile simüle edilmektedir |
| K3 | Tek para birimi (TRY) | Döviz kuru hesaplaması yoktur |
| K4 | Sözleşme dışı tablo/kolon eklenemez | Veritabanı şeması sabittir |
| K5 | AI nihai kredi kararı veremez | Yalnızca risk skoru ve öneri üretir |

---

## 5. Kullanıcı Hikayeleri ve Kabul Kriterleri

### 5.1 Auth Modülü

#### US-1.1: Kullanıcı Kaydı
**Olarak** bir kullanıcı,  
**İstiyorum ki** e-posta adresim ve şifrem ile sisteme kayıt olabileyim,  
**Böylece** bankacılık hizmetlerini kullanma sürecini başlatabileyim.

| # | Kabul Kriteri (Given / When / Then) |
|:---|:---|
| AC-1.1.1 | **Given** kayıt sayfası açık, **When** geçerli e-posta ve şifre girilip form gönderilir, **Then** kullanıcı `CUSTOMER` rolüyle oluşturulur ve başarı mesajı gösterilir. |
| AC-1.1.2 | **Given** sistemde kayıtlı bir e-posta adresi mevcut, **When** aynı e-posta ile kayıt yapılmaya çalışılır, **Then** `EMAIL_ALREADY_EXISTS` hatası döner. |
| AC-1.1.3 | **Given** kayıt formu, **When** şifre alanı boş bırakılır, **Then** validation hatası gösterilir ve form gönderilmez. |

#### US-1.2: Kullanıcı Girişi
**Olarak** bir kullanıcı veya personel,  
**İstiyorum ki** e-posta ve şifrem ile sisteme giriş yapabileyim,  
**Böylece** rolüme göre yetkilendirilmiş paneli kullanabileyim.

| # | Kabul Kriteri |
|:---|:---|
| AC-1.2.1 | **Given** geçerli kimlik bilgileri, **When** giriş yapılır, **Then** JWT token döner ve kullanıcı role göre yönlendirilir (CUSTOMER → `/dashboard`, STAFF → `/staff/kyc`). |
| AC-1.2.2 | **Given** yanlış şifre, **When** giriş denenirse, **Then** hata mesajı gösterilir. |
| AC-1.2.3 | **Given** oturum süresi dolmuş, **When** korumalı bir endpoint'e erişilir, **Then** 401 döner ve kullanıcı login sayfasına yönlendirilir. |

---

### 5.2 Customer / KYC Modülü

#### US-2.1: KYC Başvurusu
**Olarak** bir müşteri,  
**İstiyorum ki** kimlik bilgilerimi ve gelir durumumu sisteme girebilmeyim,  
**Böylece** banka hesabımın açılması için başvurabileyim.

| # | Kabul Kriteri |
|:---|:---|
| AC-2.1.1 | **Given** giriş yapmış CUSTOMER kullanıcı (profili yok), **When** KYC formu doldurulup gönderilir, **Then** müşteri kaydı `PENDING_KYC` durumuyla oluşturulur. |
| AC-2.1.2 | **Given** TC Kimlik No alanı, **When** 11 haneden farklı bir değer girilir, **Then** validation hatası gösterilir. |
| AC-2.1.3 | **Given** sistemde kayıtlı bir TC Kimlik No, **When** aynı TCKN ile başvuru yapılır, **Then** `IDENTITY_NUMBER_ALREADY_EXISTS` hatası döner. |
| AC-2.1.4 | **Given** telefon numarası alanı, **When** 11 haneden uzun numara girilir, **Then** validation hatası gösterilir. |

#### US-2.2: KYC Değerlendirme (Personel)
**Olarak** bir banka personeli,  
**İstiyorum ki** onay bekleyen müşteri başvurularını listeleyip değerlendirebilmeyim,  
**Böylece** KYC kontrollerini gerçekleştirebilmeyim.

| # | Kabul Kriteri |
|:---|:---|
| AC-2.2.1 | **Given** STAFF kullanıcı giriş yapmış, **When** KYC sayfası açılır, **Then** yalnızca `PENDING_KYC` durumundaki başvurular listelenir. |
| AC-2.2.2 | **Given** `PENDING_KYC` durumunda bir başvuru, **When** personel "Onayla" butonuna basar, **Then** durum `APPROVED` olur ve `CustomerApprovedEvent` tetiklenir. |
| AC-2.2.3 | **Given** `PENDING_KYC` durumunda bir başvuru, **When** personel "Reddet" butonuna basar, **Then** durum `REJECTED` olur. |
| AC-2.2.4 | **Given** `APPROVED` veya `REJECTED` durumunda bir başvuru, **When** tekrar durum değiştirilmeye çalışılır, **Then** `409 KYC_ALREADY_FINALIZED` hatası döner. |

---

### 5.3 Account Modülü

#### US-3.1: Hesap Görüntüleme
**Olarak** bir müşteri,  
**İstiyorum ki** banka hesabımı ve IBAN numaramı görebilmeyim,  
**Böylece** para alıp gönderebileyim.

| # | Kabul Kriteri |
|:---|:---|
| AC-3.1.1 | **Given** KYC onaylı müşteri, **When** dashboard açılır, **Then** hesap bakiyesi, IBAN ve para birimi (TRY) gösterilir. |
| AC-3.1.2 | **Given** `CustomerApprovedEvent` tetiklenmiş, **When** Account modülü event'i dinler, **Then** müşteriye otomatik olarak TRY hesabı açılır ve geçerli IBAN üretilir. |
| AC-3.1.3 | **Given** müşterinin aktif hesabı var, **When** ikinci hesap açılmaya çalışılır, **Then** `ACTIVE_ACCOUNT_ALREADY_EXISTS` hatası döner (partial unique index koruması). |

#### US-3.2: Hesap Hareketleri
**Olarak** bir müşteri,  
**İstiyorum ki** hesap hareketlerimi (gelen/giden transferler) listeleyebileyim,  
**Böylece** finansal durumumu takip edebileyim.

| # | Kabul Kriteri |
|:---|:---|
| AC-3.2.1 | **Given** hesap hareketleri mevcut, **When** dashboard'da "Son Hesap Hareketleri" bölümü görüntülenir, **Then** tüm hareketler tarih, tutar, tür (Gelen/Giden) ve açıklama ile listelenir. |
| AC-3.2.2 | **Given** filtre butonları (Tümü / Gelen / Giden), **When** bir filtre seçilir, **Then** yalnızca ilgili türdeki hareketler gösterilir. |

---

### 5.4 Transfer Modülü

#### US-4.1: Para Transferi
**Olarak** bir müşteri,  
**İstiyorum ki** hesabımdan başka bir hesaba IBAN ile para gönderebileyim,  
**Böylece** finansal işlemlerimi dijital olarak gerçekleştirebilmeyim.

| # | Kabul Kriteri |
|:---|:---|
| AC-4.1.1 | **Given** yeterli bakiye ve geçerli alıcı IBAN, **When** transfer formu gönderilir, **Then** gönderici bakiyesi düşer, alıcı bakiyesi artar ve `COMPLETED` transferi oluşur. |
| AC-4.1.2 | **Given** yetersiz bakiye, **When** transfer yapılır, **Then** `INSUFFICIENT_BALANCE` hatası döner; bakiye değişmez. |
| AC-4.1.3 | **Given** kendi hesabına transfer, **When** gönderici IBAN == alıcı IBAN, **Then** `TRANSFER_SELF_TRANSFER_NOT_ALLOWED` hatası döner. |
| AC-4.1.4 | **Given** aynı idempotency key ve aynı body, **When** ikinci kez gönderilir, **Then** ilk response döner; bakiye yalnız bir kez hareket eder. |
| AC-4.1.5 | **Given** aynı idempotency key ama farklı body, **When** gönderilir, **Then** `409 IDEMPOTENCY_KEY_REUSED` hatası döner; bakiye hareketi olmaz. |
| AC-4.1.6 | **Given** eşzamanlı iki transfer aynı gönderici hesaptan, **When** yalnızca birine yetecek bakiye varsa, **Then** en fazla uygun olan işlem başarılı olur; bakiye negatif olmaz. |
| AC-4.1.7 | **Given** ters yönlü iki eşzamanlı transfer (A→B ve B→A), **When** aynı anda işlenirse, **Then** deterministik kilit sırası sayesinde deadlock oluşmaz. |

---

### 5.5 Loan Modülü

#### US-5.1: Kredi Başvurusu
**Olarak** bir müşteri,  
**İstiyorum ki** kredi başvurusu yapıp durumunu takip edebileyim,  
**Böylece** finansal ihtiyaçlarım için kredi talebinde bulunabileyim.

| # | Kabul Kriteri |
|:---|:---|
| AC-5.1.1 | **Given** KYC onaylı müşteri, **When** tutar ve vade girilerek başvuru yapılır, **Then** `PENDING` durumunda kredi başvurusu oluşturulur. |
| AC-5.1.2 | **Given** KYC onaylı olmayan müşteri, **When** kredi başvurusu yapılmaya çalışılır, **Then** `KYC_NOT_APPROVED` hatası döner. |
| AC-5.1.3 | **Given** aktif (PENDING veya AI_REVIEWED) başvurusu olan müşteri, **When** ikinci başvuru yapılır, **Then** `ACTIVE_LOAN_APPLICATION_EXISTS` hatası döner. |

#### US-5.2: AI Risk Değerlendirmesi
**Olarak** sistem,  
**İstiyorum ki** kredi başvuruları otomatik olarak AI risk değerlendirmesinden geçsin,  
**Böylece** personel karar verirken veri odaklı bir referansa sahip olsun.

| # | Kabul Kriteri |
|:---|:---|
| AC-5.2.1 | **Given** yeni `PENDING` kredi başvurusu, **When** AI değerlendirmesi başarılı olur, **Then** risk skoru (1-100), risk seviyesi (LOW/MEDIUM/HIGH), özet ve öneri (AUTO_APPROVE/MANUAL_REVIEW/AUTO_REJECT) kaydedilir; durum `AI_REVIEWED` olur. |
| AC-5.2.2 | **Given** AI geçersiz output üretir, **When** değerlendirme tamamlanır, **Then** kredi `PENDING` kalır; `AI_REVIEWED` olmaz. |
| AC-5.2.3 | **Given** AI ilk iki denemede başarısız, **When** üçüncü deneme başarılı olur, **Then** retry zamanları doğru uygulanır (5s, 30s) ve yalnız geçerli assessment yazılır. |
| AC-5.2.4 | **Given** 3 AI denemesi de başarısız, **When** son deneme tamamlanır, **Then** kredi `PENDING` kalır, `ai_attempt_count = 3`, `ai_next_retry_at = null`. |
| AC-5.2.5 | **Given** kredi terminal durumda (APPROVED/REJECTED), **When** gecikmiş AI cevabı gelir, **Then** durum değişmez; AI sonucu sessizce atılır. |

#### US-5.3: Kredi Değerlendirme (Personel)
**Olarak** bir banka personeli,  
**İstiyorum ki** AI değerlendirmesi tamamlanmış kredi başvurularını inceleyip karar verebileyim,  
**Böylece** kredi onay/red kararlarını bilinçli şekilde alabileyim.

| # | Kabul Kriteri |
|:---|:---|
| AC-5.3.1 | **Given** STAFF kullanıcı, **When** kredi kuyruğu açılır, **Then** yalnızca `AI_REVIEWED` durumundaki başvurular AI risk bilgileriyle listelenir. |
| AC-5.3.2 | **Given** AI_REVIEWED kredi, **When** personel "Onayla" der, **Then** durum `APPROVED` olur; `LoanApprovedEvent` tetiklenir. |
| AC-5.3.3 | **Given** AI_REVIEWED kredi, **When** personel "Reddet" der, **Then** durum `REJECTED` olur; `LoanRejectedEvent` tetiklenir. |
| AC-5.3.4 | **Given** terminal durumdaki kredi, **When** tekrar onay/red yapılmaya çalışılır, **Then** `409 LOAN_ALREADY_FINALIZED` hatası döner. |
| AC-5.3.5 | **Given** eşzamanlı approve ve reject çağrıları, **When** aynı anda işlenirse, **Then** `PESSIMISTIC_WRITE` kilit sayesinde yalnız biri state'i değiştirir. |

---

### 5.6 Notification Modülü

#### US-6.1: Bildirim Takibi
**Olarak** bir kullanıcı,  
**İstiyorum ki** bana ait bildirimleri görebilmeyim ve okunmamış sayısını takip edebilmeyim,  
**Böylece** hesabımdaki önemli olaylardan anında haberdar olayım.

| # | Kabul Kriteri |
|:---|:---|
| AC-6.1.1 | **Given** başarılı transfer, **When** `TransferCompletedEvent` tetiklenir, **Then** gönderici ve alıcıya bildirim kaydı oluşturulur. |
| AC-6.1.2 | **Given** kredi onayı/reddi, **When** `LoanApprovedEvent` veya `LoanRejectedEvent` tetiklenir, **Then** müşteriye bildirim oluşturulur. |
| AC-6.1.3 | **Given** okunmamış bildirimler mevcut, **When** bildirim çanı tıklanır, **Then** bildirimler listelenir ve okunmamış sayısı güncellenir. |
| AC-6.1.4 | **Given** bildirim listesi açık, **When** "Tümünü okundu işaretle" çalıştırılır, **Then** tüm bildirimler okundu olarak işaretlenir. |

---

### 5.7 Yetkilendirme (Cross-Cutting)

#### US-7.1: Rol Bazlı Erişim Kontrolü
**Olarak** sistem yöneticisi,  
**İstiyorum ki** CUSTOMER ve STAFF ekranları kesin olarak ayrılmış olsun,  
**Böylece** yetkisiz erişim engellensin.

| # | Kabul Kriteri |
|:---|:---|
| AC-7.1.1 | **Given** CUSTOMER kullanıcı, **When** `/staff/*` rotalarına erişmeye çalışır, **Then** login sayfasına yönlendirilir. |
| AC-7.1.2 | **Given** CUSTOMER kullanıcı, **When** başka müşterinin hesap/kredi bilgisine erişmeye çalışır, **Then** `403 Forbidden` döner. |
| AC-7.1.3 | **Given** CUSTOMER kullanıcı, **When** KYC approve/reject veya loan karar endpoint'lerine istek atar, **Then** `403 Forbidden` döner. |
| AC-7.1.4 | **Given** token süresi dolmuş, **When** korumalı endpoint'e erişilir, **Then** `401 Unauthorized` döner ve frontend login'e yönlendirir. |

---

## 6. İş Kuralları Özet Tablosu

| Kod | Modül | Kural | Uygulanma Şekli |
|:---|:---|:---|:---|
| BR-01 | Auth | E-posta adresleri unique olmalıdır | DB UNIQUE constraint |
| BR-02 | Auth | Şifreler BCrypt ile hash'lenerek saklanır | `BCryptPasswordEncoder` |
| BR-03 | Auth | Varsayılan rol `CUSTOMER`; STAFF sadece seed data ile atanır | Kayıt servisi |
| BR-04 | Auth | JWT olmadan korumalı endpoint'lere erişilemez | Spring Security filter |
| BR-05 | KYC | TCKN 11 hane olmalıdır | Zod + Jakarta Validation |
| BR-06 | KYC | TCKN unique olmalıdır | DB UNIQUE constraint |
| BR-07 | KYC | APPROVED/REJECTED terminal durumdur; geri alınamaz | Service layer state check |
| BR-08 | KYC | Onay sonrası otomatik hesap açılır | `CustomerApprovedEvent` → Account listener |
| BR-09 | Account | KYC onaylı olmayan müşteriye hesap açılamaz | Event-driven; yalnız onay sonrası tetiklenir |
| BR-10 | Account | Müşteri başına tek aktif hesap | Partial unique index |
| BR-11 | Account | Bakiye negatif olamaz | Transfer service balance check |
| BR-12 | Transfer | Idempotency key + fingerprint ile çift işlem engellenir | SHA-256 hash + unique index |
| BR-13 | Transfer | Kendi hesabına transfer yapılamaz | Service layer kontrolü |
| BR-14 | Transfer | Eşzamanlı transferlerde deterministik kilit sırası | UUID lexicographic sort + `PESSIMISTIC_WRITE` |
| BR-15 | Loan | Müşteri başına tek aktif kredi başvurusu | Partial unique index |
| BR-16 | Loan | AI nihai karar veremez; yalnızca risk skoru ve öneri üretir | Mock client + service isolation |
| BR-17 | Loan | APPROVED/REJECTED terminal durumdur | `PESSIMISTIC_WRITE` + state check |
| BR-18 | Loan | AI retry: max 3 deneme (0s, 5s, 30s arası) | `@Scheduled` job |
| BR-19 | Notification | Event-driven bildirim: transfer, kredi onay/red | `@TransactionalEventListener(AFTER_COMMIT)` |

---

## 7. Alan Sözlüğü (Data Dictionary / Glossary)

| Terim | Tanım | Bağlam |
|:---|:---|:---|
| **KYC** | Know Your Customer — Müşterini Tanı. Bankacılık düzenlemelerine uygun kimlik doğrulama süreci. | Customer modülü |
| **IBAN** | International Bank Account Number. TR + 24 haneli format. | Account modülü |
| **JWT** | JSON Web Token. Stateless authentication için kullanılan imzalı token. HS256 ile imzalanır, 30 dk geçerlidir. | Auth modülü |
| **BCrypt** | Parola hash algoritması. Şifrelerin veritabanında güvenli saklanmasını sağlar. | Auth modülü |
| **Idempotency Key** | Tekrarlanan isteklerin aynı sonucu üretmesini garanti eden UUID. Client tarafından üretilir. | Transfer modülü |
| **Request Fingerprint** | Transfer parametrelerinin (receiverIban + amount + description) SHA-256 hash'i. İdempotency doğrulamasında kullanılır. | Transfer modülü |
| **PESSIMISTIC_WRITE** | JPA kilit modu. `SELECT FOR UPDATE` sorgusu ile satır düzeyinde yazma kilidi sağlar. | Transfer, Loan modülü |
| **Deadlock** | İki veya daha fazla transaction'ın birbirinin kilidini beklemesi. Deterministik kilit sırası ile önlenir. | Transfer modülü |
| **Terminal State** | Geri dönüşü olmayan son durum (APPROVED, REJECTED). Bu durumlardan başka bir duruma geçiş yapılamaz. | KYC, Loan modülü |
| **Event-Driven** | Olaya dayalı mimari. Bir modül olay yayınlar, dinleyen modül tepki verir. Spring `ApplicationEventPublisher` ile gerçekleştirilir. | Cross-cutting |
| **AFTER_COMMIT** | Event listener fazı. Transaction başarıyla commit edildikten sonra event işlenir; rollback durumunda event tetiklenmez. | Notification modülü |
| **Modular Monolith** | Tek process'te çalışan ancak modülleri birbirinden izole edilmiş mimari desen. | Mimari karar |
| **Mock AI Client** | Gerçek AI sağlayıcısı yerine kullanılan simülasyon istemcisi. Deterministik risk skoru üretir. | Loan modülü |
| **Seed Data** | Geliştirme ve demo ortamında kullanılan önceden tanımlanmış test verileri. Flyway migration ile yüklenir. | Altyapı |
| **Route Guard** | Frontend'de rol bazlı sayfa erişim kontrolü. Yetkisiz kullanıcıyı login sayfasına yönlendirir. | Frontend |
| **TanStack Query** | React uygulamalarında sunucu state yönetimi kütüphanesi. Otomatik cache, refetch ve background sync sağlar. | Frontend |
| **Zod** | TypeScript-first schema validation kütüphanesi. React Hook Form ile entegre çalışır. | Frontend |
| **Testcontainers** | Test ortamında gerçek PostgreSQL container'ı başlatarak integration test çalıştıran Java kütüphanesi. | Test altyapısı |

---

## 8. Fonksiyonel Olmayan Gereksinimler

| # | Gereksinim | Hedef | Doğrulama |
|:---|:---|:---|:---|
| NFR-01 | **Güvenlik** | Tüm API endpoint'leri JWT ile korunmalıdır | Spring Security filter chain |
| NFR-02 | **Veri Bütünlüğü** | Para transferlerinde çift harcama engellenmelidir | Idempotency + PESSIMISTIC_WRITE |
| NFR-03 | **Eşzamanlılık** | Eşzamanlı transferlerde deadlock oluşmamalıdır | Deterministik UUID sıralama |
| NFR-04 | **Denetlenebilirlik** | Tüm state geçişleri `reviewed_by` ve `reviewed_at` ile kaydedilmelidir | JPA entity alanları |
| NFR-05 | **Taşınabilirlik** | Docker Compose ile tek komutla ayağa kalkmalıdır | `docker-compose.yml` |
| NFR-06 | **Test Edilebilirlik** | Backend testleri gerçek PostgreSQL ile çalışmalıdır | Testcontainers |
| NFR-07 | **Responsive Tasarım** | Masaüstü ve tablet ekranlarda kullanılabilir olmalıdır | Tailwind CSS responsive utilities |
| NFR-08 | **Hata Yönetimi** | Tüm API hataları standart formatta dönmelidir | `@RestControllerAdvice` |
