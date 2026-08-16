# CoreBank — Kullanım Kılavuzu

**Proje:** CoreBank (Kurumsal Bankacılık Platformu)  
**Sürüm:** v2.0-FINAL  
**Tarih:** 2026-08-16  
**Hazırlayan:** Ege Bozkurt (Sistem Analisti)  
**Değerlendirme Kriteri:** Bölüm 29.9-D — Kullanım Kılavuzu ve SSS

---

## Bölüm A: Kurulum Rehberi

### 1. Ön Gereksinimler

Aşağıdaki yazılımların sisteminizde kurulu ve çalışır durumda olması gerekmektedir:

| Yazılım | Minimum Sürüm | İndirme Bağlantısı | Doğrulama Komutu |
|:---|:---|:---|:---|
| Java (JDK) | 21 LTS | adoptium.net | `java -version` |
| Node.js | 20+ | nodejs.org | `node -v` |
| npm | 10+ | Node.js ile gelir | `npm -v` |
| Docker | 24+ | docker.com | `docker --version` |
| Docker Compose | 2.x | Docker ile gelir | `docker compose version` |
| Git | 2.x | git-scm.com | `git --version` |

### 2. Projeyi İndirme

```bash
git clone <repository-url>
cd CoreBank
```

### 3. Veritabanı Kurulumu (PostgreSQL — Docker)

**Adım 1:** Docker'ın çalıştığından emin olun.

**Adım 2:** Proje kök dizininde PostgreSQL container'ını başlatın:

```bash
docker-compose up -d
```

Bu komut PostgreSQL 16 veritabanını `localhost:5432` adresinde başlatır.

**Doğrulama:**
```bash
docker ps
```
`corebank-postgres` container'ının `Up` durumunda olduğunu görmelisiniz.

### 4. Backend Çalıştırma

```bash
cd backend
./mvnw spring-boot:run
```

Windows ortamında:
```bash
cd backend
mvnw.cmd spring-boot:run
```

Backend `http://localhost:8080` adresinde başlar. İlk çalıştırmada Flyway migration'ları otomatik olarak çalışır ve demo kullanıcıları oluşturulur.

**Başarılı başlatma logları:**
```
Started CoreBankApplication in X seconds
Flyway: Successfully applied 6 migrations
```

### 5. Müşteri Uygulaması (frontend-customer)

```bash
cd frontend-customer
npm install
npm run dev
```

Müşteri uygulaması `http://localhost:5173` adresinde çalışır.

### 6. Personel Paneli (frontend-staff)

```bash
cd frontend-staff
npm install
npm run dev
```

Personel paneli `http://localhost:5174` adresinde çalışır.

### 7. Demo Kullanıcıları

Sistem önceden tanımlı 3 demo kullanıcısı ile gelir:

| Kullanıcı | E-posta | Şifre | Rol | Uygulama | Durum |
|:---|:---|:---|:---|:---|:---|
| Demo Personel | `staff@corebank.com` | `password123` | STAFF | localhost:5174 | — |
| Onaylı Müşteri | `customer@corebank.com` | `password123` | CUSTOMER | localhost:5173 | KYC onaylı, 5.000 TRY bakiye |
| Bekleyen Müşteri | `pending@corebank.com` | `password123` | CUSTOMER | localhost:5173 | KYC beklemede |

### 8. Test Komutları

**Backend testleri** (Docker çalışıyor olmalı — Testcontainers kullanır):
```bash
cd backend
./mvnw test
```

**Frontend testleri:**
```bash
cd frontend-customer
npm run test

cd frontend-staff
npm run test
```

**Frontend type check ve production build:**
```bash
cd frontend-customer
npm run typecheck
npm run build

cd frontend-staff
npm run typecheck
npm run build
```

---

## Bölüm B: Müşteri Uygulaması Kullanım Rehberi

### Ekran 1: Kayıt Sayfası (`/register`)

**Amaç:** Yeni müşteri hesabı oluşturma.

**Adımlar:**
1. Tarayıcıda `http://localhost:5173` adresine gidin.
2. "Hesap Oluştur" bağlantısına tıklayın.
3. E-posta adresi ve şifre girin.
4. "Kayıt Ol" butonuna tıklayın.
5. Başarılı kayıt sonrası giriş sayfasına yönlendirilirsiniz.

**Dikkat Edilecekler:**
- E-posta adresi daha önce kullanılmamış olmalıdır.
- Şifre alanı boş bırakılamaz.

---

### Ekran 2: Giriş Sayfası (`/login`)

**Amaç:** Sisteme giriş yapma.

**Adımlar:**
1. E-posta ve şifre bilgilerinizi girin.
2. "Giriş Yap" butonuna tıklayın.
3. Başarılı girişte Dashboard sayfasına yönlendirilirsiniz.

**Hata Durumları:**
- Yanlış e-posta veya şifre → "Geçersiz kimlik bilgileri" mesajı görünür.

---

### Ekran 3: KYC Başvuru Formu (Dashboard — profil yoksa)

**Amaç:** Banka hesabı açılabilmesi için kimlik bilgilerini sisteme girme.

**Ön Koşul:** Yeni kayıt olmuş ve henüz KYC başvurusu yapmamış kullanıcı.

**Adımlar:**
1. Dashboard açıldığında KYC formu otomatik olarak gösterilir.
2. Aşağıdaki alanları doldurun:

| Alan | Zorunlu | Format | Açıklama |
|:---|:---|:---|:---|
| Ad | Evet | Metin | Müşterinin adı |
| Soyad | Evet | Metin | Müşterinin soyadı |
| TC Kimlik No | Evet | 11 hane (sayısal) | Türkiye Cumhuriyeti kimlik numarası |
| Telefon | Hayır | Max 11 hane | 05XX XXX XXXX formatı |
| Aylık Gelir (TRY) | Evet | Sayısal (≥ 0) | Aylık net gelir |

3. "Başvuru Yap" butonuna tıklayın.
4. "Başvurunuz alındı! Onay bekliyor." mesajı görünür.
5. Personel onayından sonra hesabınız otomatik olarak açılır.

---

### Ekran 4: Dashboard (`/dashboard`)

**Amaç:** Hesap bilgileri, kredi özeti ve hesap hareketlerini görüntüleme.

**Düzen:** 3 sütunlu layout

| Bölge | İçerik |
|:---|:---|
| Sol Kenar Çubuğu | Logo, menü (Dashboard, Profil, Transfer, Krediler), çıkış butonu |
| Orta Alan (Üst) | Hesap bakiyesi + IBAN kartı, Kredi başvuruları özeti |
| Orta Alan (Alt) | Son hesap hareketleri (filtrelenebilir: Tümü / Gelen / Giden) |
| Sağ Alan | AI Sanal Asistan (chatbot) |

**Hesap Kartı:**
- Güncel bakiye (TRY formatında)
- IBAN numarası
- Para birimi (TRY)

**Hesap Hareketleri:**
- Her hareket: tarih, tutar, tür (gelen/giden) ve bakiye gösterir.
- Filtre butonları ile sadece gelen veya giden hareketler görüntülenebilir.

---

### Ekran 5: Profil Sayfası (`/profile`)

**Amaç:** Müşteri bilgilerini ve KYC durumunu görüntüleme.

**Gösterilen Bilgiler:**
- Ad, Soyad
- TC Kimlik No (maskeli: `123****8901`)
- Telefon numarası
- Aylık gelir
- KYC durumu (Onaylandı / Beklemede / Reddedildi)

---

### Ekran 6: Para Transferi (`/transfer`)

**Amaç:** Başka bir hesaba IBAN ile para gönderme.

**Adımlar:**
1. Sol menüden "Transfer" sekmesine tıklayın.
2. Formu doldurun:

| Alan | Zorunlu | Açıklama |
|:---|:---|:---|
| Gönderici Hesap | Evet | Dropdown'dan kendi hesabınızı seçin |
| Alıcı IBAN | Evet | Alıcının TR ile başlayan IBAN numarası |
| Tutar (TRY) | Evet | En az 0.01 TRY |
| Açıklama | Hayır | Opsiyonel transfer açıklaması |

3. "Transfer Yap" butonuna tıklayın.
4. Başarılı transferde yeşil bildirim mesajı gösterilir.
5. Bakiyeniz otomatik olarak güncellenir.

**Güvenlik Özellikleri:**
- Her transfer için otomatik idempotency key üretilir (çift gönderim engeli).
- Transfer işlemi sırasında buton devre dışı kalır (loading state).
- Yetersiz bakiyede anlamlı hata mesajı gösterilir.
- Kendi hesabınıza transfer yapılamaz.

---

### Ekran 7: Krediler Sayfası (`/loans`)

**Amaç:** Kredi başvurusu yapma ve başvuru durumunu takip etme.

**Kredi Başvurusu:**
1. Sol menüden "Krediler" sekmesine tıklayın.
2. Talep edilen tutar ve vade (ay) girin.
3. "Başvuru Yap" butonuna tıklayın.
4. Başvuru `Beklemede` durumunda oluşturulur.

**Başvuru Takibi:**
- Her başvurunun durumu aşağıdaki etiketlerle gösterilir:

| Durum | Etiket Rengi | Açıklama |
|:---|:---|:---|
| PENDING | Sarı | AI değerlendirmesi bekleniyor |
| AI_REVIEWED | Mavi | AI inceledi, personel kararı bekleniyor |
| APPROVED | Yeşil | Onaylandı |
| REJECTED | Kırmızı | Reddedildi |

- AI değerlendirmesi tamamlandığında risk skoru, risk seviyesi ve öneri görüntülenir.

**Kurallar:**
- KYC onayı olmadan kredi başvurusu yapılamaz.
- Aynı anda yalnızca 1 aktif başvuru olabilir (PENDING veya AI_REVIEWED).

---

### Bildirimler (Bildirim Çanı)

**Konum:** Sağ üst köşe.

**Çalışma Şekli:**
- Transfer, kredi onay ve kredi red olaylarında otomatik bildirim oluşturulur.
- Okunmamış bildirim sayısı çan simgesinin yanında gösterilir.
- Çana tıklayarak bildirimleri görüntüleyebilirsiniz.
- "Tümünü okundu işaretle" ile tüm bildirimleri okunmuş olarak işaretleyebilirsiniz.

---

## Bölüm C: Personel Paneli Kullanım Rehberi

### Ekran 1: Personel Girişi (`/login`)

**Adımlar:**
1. Tarayıcıda `http://localhost:5174` adresine gidin.
2. Personel e-posta ve şifresini girin.
3. "Giriş Yap" butonuna tıklayın.
4. KYC değerlendirme sayfasına yönlendirilirsiniz.

**Demo bilgileri:** `staff@corebank.com` / `password123`

---

### Ekran 2: KYC Değerlendirme (`/staff/kyc`)

**Amaç:** Müşteri KYC başvurularını inceleme ve onay/red kararı verme.

**Ekran Düzeni:**
- Onay bekleyen (`PENDING_KYC`) müşteri başvuruları kart listesi olarak gösterilir.
- Her kart: müşteri adı, soyadı, TCKN, telefon, aylık gelir ve başvuru tarihi bilgilerini içerir.

**İşlem Adımları:**
1. Başvuruyu inceleyin (müşteri bilgileri kartta görünür).
2. "Onayla" veya "Reddet" butonuna tıklayın.

**Onay Sonrası:**
- Müşterinin durumu `APPROVED` olur.
- Otomatik olarak TRY hesabı ve IBAN oluşturulur.
- Kart listeden kaldırılır.

**Red Sonrası:**
- Müşterinin durumu `REJECTED` olur.
- Kart listeden kaldırılır.

---

### Ekran 3: Kredi Değerlendirme (`/staff/loans`)

**Amaç:** AI tarafından incelenmiş kredi başvurularına nihai karar verme.

**Ekran Düzeni:**
- Yalnızca `AI_REVIEWED` durumundaki başvurular listelenir.
- Her kart aşağıdaki AI değerlendirme bilgilerini gösterir:

| Bilgi | Açıklama |
|:---|:---|
| Müşteri Adı | Başvuru sahibi |
| Talep Edilen Tutar | Kredi tutarı (TRY) |
| Vade | Ay cinsinden geri ödeme süresi |
| AI Risk Skoru | 1-100 arası puan |
| Risk Seviyesi | LOW / MEDIUM / HIGH |
| AI Özeti | Risk analizi açıklaması |
| AI Önerisi | AUTO_APPROVE / MANUAL_REVIEW / AUTO_REJECT |

**İşlem Adımları:**
1. AI değerlendirmesini inceleyin.
2. "Onayla" veya "Reddet" butonuna tıklayın.

**Kritik Kural:** AI yalnızca öneri üretir; nihai karar her zaman personele aittir. AI'ın `AUTO_APPROVE` önerisi vermiş olması, personelin otomatik onay vermesi gerektiği anlamına gelmez.

---

## Bölüm D: Sık Sorulan Sorular (SSS)

### Genel

**S: Uygulama hangi tarayıcılarda çalışır?**  
C: Chrome, Firefox, Edge ve Safari'nin güncel sürümlerinde sorunsuz çalışır.

**S: Uygulama internete bağlı olmadan çalışır mı?**  
C: Evet. Tüm bileşenler localhost üzerinde çalışır, internet bağlantısı gerektirmez (ilk kurulumda bağımlılıkları indirmek hariç).

**S: Docker olmadan çalıştırabilir miyim?**  
C: Hayır. PostgreSQL Docker container'ı olarak çalışır. Backend testleri de Testcontainers ile Docker üzerinden PostgreSQL başlatır.

---

### Müşteri

**S: KYC başvurum ne kadar sürede onaylanır?**  
C: Personel tarafından manuel olarak onaylanır. Demo ortamında anında onaylayabilirsiniz.

**S: Neden kredi başvurusu yapamıyorum?**  
C: KYC başvurunuz onaylanmış olmalıdır. Ayrıca halihazırda aktif bir kredi başvurunuz (PENDING veya AI_REVIEWED) varsa ikinci başvuru yapılamaz.

**S: Kendi hesabıma neden transfer yapamıyorum?**  
C: Güvenlik kuralı gereği kendi hesabınıza transfer (self-transfer) engellenmiştir.

**S: Transfer yaptım ama para iki kez çekildi mi?**  
C: Hayır. Her transferde otomatik olarak üretilen `Idempotency-Key` sayesinde aynı işlem iki kez gerçekleşmez. Ağ kesintisi nedeniyle tekrarlanan isteklerde bile bakiye yalnızca bir kez hareket eder.

**S: Hesap hareketlerimi filtreleyebilir miyim?**  
C: Evet. Dashboard'da "Tümü", "Gelen" ve "Giden" filtre butonlarını kullanabilirsiniz.

---

### Personel

**S: AI risk skoru ne anlama gelir?**  
C: 1-100 arası bir puan. Düşük skor düşük riski, yüksek skor yüksek riski ifade eder. LOW (0-33), MEDIUM (34-66), HIGH (67-100).

**S: AI'ın önerisine uymak zorunda mıyım?**  
C: Hayır. AI yalnızca tavsiye verir. Nihai onay/red kararı tamamen personele aittir.

**S: Onayladığım bir krediyi geri alabilir miyim?**  
C: Hayır. APPROVED ve REJECTED terminal durumlardır, geri alınamazlar.

**S: Neden bazı kredi başvuruları listede görünmüyor?**  
C: Kredi değerlendirme kuyruğunda yalnızca `AI_REVIEWED` durumundaki başvurular gösterilir. `PENDING` durumunda olanlar henüz AI değerlendirmesi beklemektedir.

---

### Teknik Sorun Giderme

**S: Backend başlatılamıyor — "Port 8080 already in use" hatası.**  
C: Başka bir process 8080 portunu kullanıyor. `lsof -i :8080` (macOS/Linux) veya `netstat -ano | findstr :8080` (Windows) ile process'i bulup kapatın.

**S: "Flyway migration failed" hatası alıyorum.**  
C: PostgreSQL container'ının çalıştığından emin olun (`docker ps`). Container çalışmıyorsa `docker-compose up -d` ile başlatın.

**S: Frontend açılıyor ama API istekleri başarısız oluyor.**  
C: Backend'in `http://localhost:8080` adresinde çalıştığından emin olun. CORS ayarları yalnızca `localhost:5173` ve `localhost:5174` origin'lerini kabul eder.

**S: Testler başarısız oluyor.**  
C: Backend testleri Docker çalışıyor olmasını gerektirir (Testcontainers). Docker'ın aktif olduğundan emin olun.

**S: "npm install" başarısız oluyor.**  
C: Node.js 20+ sürümünün kurulu olduğundan emin olun. `node -v` ile kontrol edebilirsiniz.

---

## Bölüm E: Sürüm Notları

### v2.0-FINAL (2026-08-16)

**Yeni Özellikler:**
- 3 sütunlu Dashboard layout (Hesaplar + Krediler | Hareketler | AI Asistan)
- Bildirim sistemi (NotificationBell + okunmamış sayacı)
- Hesap hareketleri görüntüleme ve filtreleme (Gelen/Giden/Tümü)
- AI Virtual Assistant (müşteri chatbot)
- Personel analytics dashboard istatistikleri
- Müşteri ve personel uygulamaları ayrımı (B2C / B2E)

**Teknik İyileştirmeler:**
- IBAN üretiminde mod-97 checksum doğrulaması
- Frontend-customer ve frontend-staff olarak mimari ayrım
- Bildirim modülü REST endpoint'leri ve frontend entegrasyonu
- Telefon numarası uzunluk doğrulaması (max 11 hane)
- Transfer select arrow UI düzeltmesi
- Arka plan rengi birleştirme (mat turuncu tema)

### v1.0 (İlk Sürüm)

**Temel Özellikler:**
- JWT tabanlı kimlik doğrulama ve yetkilendirme
- KYC müşteri başvuru ve onay sistemi
- Otomatik hesap açma (event-driven)
- IBAN tabanlı para transferi (idempotency + concurrency güvenliği)
- AI destekli kredi risk değerlendirmesi (mock)
- Event-driven bildirim altyapısı (backend)
- 15 backend integration test, 8 frontend test
