# CoreBank — AI Çalışma Günlüğü, Prompt Mühendisliği ve Denetim Raporu

**Proje:** CoreBank (Enterprise Modular Monolith Banking Platform)  
**Rol:** Sistem Analisti & AI Direktörü (Human-in-the-Loop)  
**Hedef Kriter:** Bölüm 29.3, 29.11, 29.12 Değerlendirme Ölçütleri (%20 AI Kullanım Olgunluğu)  
**Sürüm:** v2.0-FINAL  

---

## 📌 Doküman Hakkında ve Yönetici Özeti

Bu doküman; **CoreBank** projesinin geliştirilmesinde yapay zeka araçlarının (Claude Opus 4.6, Claude 3.5 Sonnet) nasıl kullanıldığını, insan analist ile AI arasındaki **işbirliği ve karar paylaşımı sürecini** kronolojik olarak belgeleyen resmi **AI Çalışma Günlüğü ve Prompt Kütüphanesidir.** AI önerilerde bulunmuş, insan analist bu önerileri değerlendirip yönlendirmiştir; kritik mimari, güvenlik ve UX kararları insan tarafından verilmiştir.

> 💡 **Temel Felsefe:** Projede Context Engineering (katı teknik sözleşmeler), Prompt Chaining (kademeli prompt zincirleri) ve Human-in-the-Loop Iterations (insan denetimli geri bildirim döngüleri) ile çalışılmıştır. AI kod üretme, refactoring ve test yazma gibi execution görevlerini üstlenirken; mimari kararlar, güvenlik politikaları ve tasarım tercihleri insan tarafından belirlenmiştir.

---

## ⚖️ 1. İnsan vs. AI Rol ve Karar Matrisi

| Alan / Karar | İnsan Analist (Siz) | Yapay Zeka (AI / Opus) | Sonuç & Mühendislik Değeri |
| :--- | :--- | :--- | :--- |
| **Mimari Karar** | B2C (Müşteri) ve B2E (Personel) ayrı iki bağımsız React uygulamasına bölünmeli. | Başlangıçta tek bir frontend içine tıkıştırmıştı. | Kurumsal bankacılık standartlarına uygun izolasyon sağlandı. |
| **Eşzamanlılık & Kilit** | Deadlock'u önlemek için Hesap ID'leri alfabetik sıralanıp `PESSIMISTIC_WRITE` alınacak kuralı kondu. | Verilen kuralı Java JPA/Hibernate koduna döktü. | Eşzamanlı transferlerde %100 deadlock güvenliği. |
| **Finansal Idempotency** | Transfer parametreleri normalize edilip `SHA-256 Fingerprint` üretilecek kuralı verildi. | Hash algoritması ve unique index exception yakalama kodunu yazdı. | Çift para çekimi (Double Spending) engellendi. |
| **Yapay Zeka Sınırı** | AI asla doğrudan kredi onaylayamaz, sadece risk skoru üretir; nihai karar insandadır (STAFF). | Mock risk motoru ve DTO'ları kurdu. | Finansal regülasyon ve etik AI uyumu sağlandı. |
| **Görsel Tasarım (UI/UX)** | Tam ekran turuncu zemin + yüzen beyaz kartlar (Ziraat konsepti) ve 3 sütunlu Dashboard layout'u emredildi. | TailwindCSS sınıflarını uyguladı. | Sıradan bootstrap şablonundan kurumsal FinTech kimliğine geçildi. |

---

## 📜 2. Kronolojik Prompt Kütüphanesi ve İterasyonlar

Aşağıda projenin sıfır noktasından kurumsal v2.0 seviyesine kadar yapay zekaya verilen **gerçek prompt zincirleri** ve arkasındaki analist gerekçeleri yer almaktadır:

```
                                PROMPT GELİŞİM AKIŞI
                                
  [ADIM 1: ANA SÖZLEŞME] ──► [ADIM 2: MİMARİ BÖLÜNME] ──► [ADIM 3: UI/UX DÖNÜŞÜMÜ]
  (PROJECT_PROMPT_FINAL)      (frontend-customer & staff)   (Ziraat/Orange Floating Cards)
                                                                      │
  [ADIM 5: HUMAN-IN-THE-LOOP] ◄── [ADIM 4: v2.0 ENTERPRISE FAZLARI] ◄─┘
  (3-Sütunlu Grid & UX Polish)   (Ledger + Analytics + Chatbot)
```

---

### 🔹 PROMPT 1: Sıfırdan Mimari İnşa ve Katı Teknik Sözleşme
* **Hedef:** Projenin omurgasını kurmak ve yapay zekanın halüsinasyon görmesini 14 katı kural ile engellemek.
* **Kullanılan Context:** `PROJECT_PROMPT_FINAL.md`

```text
Bu belgeye göre CoreBank projesini sıfırdan oluşturmaya başla.
(Prompta yüklenen belge: PROJECT_PROMPT_FINAL)

PROJECT.md'yi ana teknik sözleşme olarak kabul et.

Geliştirme ortamı hazır:
- Java 21.0.12 LTS
- Node.js 24.19.0
- npm 11.17.0
- Docker 29.6.2
- Docker Compose 5.3.1

Mevcut projeyi bu sözleşmeye göre kontrol et. Backend ve frontend'in build/test durumunu doğrula ve mevcut hataları düzelt.
Sözleşmeyle çelişen implementation varsa sözleşmeye uygun şekilde düzelt.
Yeni feature ekleme veya kapsamı genişletme.
Kontroller ve düzeltmeler tamamlanana kadar çalışmaya devam et.
```

---

### 🔹 PROMPT 2: Mimari Refactoring — B2C ve B2E Ayrımı (Frontend Split)
* **Analist Gerekçesi:** Yapay zekanın ürettiği tek parça monolitik arayüzün gerçek bankacılık güvenlik ve kanal yönetimi pratiklerine aykırı olduğunun tespiti üzerine verildi.
* **Kullanılan Context:** `PROJECT_PROMPT_FINAL.md`

```text
Bu belge CoreBank projesinin teknik sözleşmesidir. Backend ve API bu sözleşmeye göre tamamlandı, değişmeyecek.
Proje tamamlandı ve çalışır durumda:
- Backend: Spring Boot 3.3.2, Java 21, PostgreSQL 16 (Docker)
- Frontend: React 19, TypeScript, Vite, Tailwind CSS
- 15/15 backend integration test, 8/8 frontend test geçiyor
- Uygulama localhost:8080 (backend) + localhost:5173 (frontend)

Geliştirme ortamı:
- Java: C:\Program Files\Microsoft\jdk-21.0.12.8-hotspot
- Node: C:\Program Files\nodejs
- Docker PostgreSQL: corebank-postgres (port 5432)
- Maven wrapper: backend/mvnw.cmd

Yapılacak iş:
Şu an tek bir frontend var (frontend/ dizininde). Bunu ikiye ayır:
1. frontend-customer/ — Müşteri uygulaması (login, register, dashboard, profil, transfer, krediler). Vite portu 5173 olsun.
2. frontend-staff/ — Banka personeli back-office paneli (login, KYC onay, kredi onay). Vite portu 5174 olsun.

Her iki uygulama aynı backend API'yi kullanacak. Monorepo (npm workspaces vb.) gibi karmaşık mimariler KURMA. Gerekirse api client, typs ve auth dosyalarını iki projeye de kopyalayabilirsin (duplication kabul edilebilir). Yeter ki projeler birbirinden %100 bağımsız olsun. Mevcut frontend'deki tüm işlevselliği koru, testleri her iki proje için güncelle. Eski frontend/ dizinini tamamen sil.
```

---

### 🔹 PROMPT 3: Kurumsal Kimlik & UI/UX Tasarım Dönüşümü
* **Analist Gerekçesi:** Müşteri uygulamasının modern bir FinTech (Ziraat Bankası tam ekran turuncu zemin + yüzen beyaz kartlar), personel uygulamasının ise ciddi ve veri odaklı bir kurumsal yönetim paneli olması talimatı.

```text
CoreBank projemizin frontend mimarisini başarıyla ikiye ayırdık. Şimdi bu iki uygulamanın (Müşteri ve Personel) kullanıcı arayüzü (UI) ve kullanıcı deneyimi (UX) tasarımlarını birbirinden tamamen farklı konseptlere taşımanı istiyorum. Hiçbir fonksiyoneliteyi (React Router, API istekleri, State'ler) BOZMADAN sadece TailwindCSS sınıflarını (class'larını) ve index.css dosyalarını güncelleyerek şu iki tasarımı uygula:

1. frontend-customer (Müşteri Uygulaması - Modern & FinTech Tarzı)
- Ana renk temasını Turuncu (Orange/Amber) tonlarına çevir (Örn: ING Bank veya Garanti BBVA hissiyatı).
- Tasarıma "Glassmorphism" (Cam efekti) uygula. Arka planlarda hafif gradient'ler, kartlarda (Card) yarı saydam beyaz arka planlar (bg-white/70 veya bg-white/30) ve backdrop-blur-md (cam bulanıklığı) kullan.
- Kenarları daha yumuşak yap (rounded-2xl veya rounded-3xl).
- Butonlara hover (üzerine gelince) parlayan veya hafif yukarı kalkan dinamik animasyonlar ekle.
- Müşterinin içeride geçirdiği zamanı keyifli hale getirecek, çok premium ve şık bir son kullanıcı (B2C) arayüzü olsun.

2. frontend-staff (Personel Back-Office - Kurumsal & Ciddi)
- Bu kısım banka memurlarının günde 8 saat veri okuduğu bir admin panelidir. Bu yüzden cam efekti veya süslü gradientler KULLANMA.
- Renk teması Mavi (Blue/Slate) ve beyaz ağırlıklı, yüksek kontrastlı ve göz yormayan kurumsal bir tarzda kalsın.
- Kenarlar daha keskin (rounded-md veya rounded-lg) olsun.
- Tasarım tamamen sade, veriyi (tabloları, yazıları) okumayı kolaylaştıran, beyaz arka planlı, temiz ve klasik bir "Core Banking / Admin Dashboard" hissiyatında olsun.

Her iki projedeki Layout.tsx, index.css, tailwind.config.js ve sayfa bileşenlerini (sayfaları) bu kurallara göre yeniden şekillendir. İşlevselliğin ve testlerin bozulmadığından %100 emin ol.
```

---

### 🔹 PROMPT 4: CoreBank v2.0 — Çok Fazlı Kurumsal Yetenek Paketi
* **Analist Gerekçesi:** Sistemin sadece bir kredi prototipi olmaktan çıkarılıp çift taraflı muhasebe (Ledger), Recharts analitik grafikleri, kural tabanlı yapay zeka asistanı ve bildirim motoruyla tam teşekküllü bir bankacılık çekirdeğine dönüştürülmesi.
* **Kullanılan Context:** `06_NEW_FEATURES_PROMPT.md`

```text
## CoreBank v2.0 — Devam Prompt'u

### Proje Bilgisi
- Konum: C:\Users\egebo\OneDrive\Masaüstü\CoreBank
- Mimari: Java 21 + Spring Boot 3.3.2 + PostgreSQL 16 (modüler monolit) + 2 ayrı React 19/TypeScript/Tailwind frontend (frontend-customer port 5173, frontend-staff port 5174)
- Branch: master
- JAVA_HOME: C:\Program Files\Microsoft\jdk-21.0.12.8-hotspot
- Node: C:\Program Files\nodejs

### Tamamlanan Fazlar

#### FAZ 1: Transaction Ledger ✅
- V4__create_transactions.sql migration oluşturuldu
- Transaction entity, TransactionType enum, TransactionRepository, TransactionService, TransactionResponse DTO oluşturuldu (account modülü altında)
- TransferService.executeTransfer içinde atomik DEBIT/CREDIT kayıtları yazılıyor
- AccountController'a GET /api/v1/accounts/{accountId}/transactions?type= endpoint'i eklendi
- frontend-customer/DashboardPage.tsx'e filtreli hareketler listesi eklendi
- 15/15 backend test geçiyor, build başarılı

#### FAZ 2: Staff Analytics Dashboard ✅
- analytics modülü oluşturuldu: StaffAnalyticsService, StaffAnalyticsController, AnalyticsSummaryResponse
- GET /api/v1/staff/analytics/summary endpoint'i (STAFF only)
- recharts kütüphanesi yüklendi; 4 KPI kartı, Donut Chart (risk), Bar Chart (durum) ve yüksek risk tablosu yapıldı
- 15/15 test geçiyor, build başarılı

### Yapılacak Fazlar: FAZ 3 (Chatbot) ve FAZ 4 (Bildirimler)
- Chatbot: Harici LLM gerektirmeyen, react-query cache'inden okuyan kural tabanlı VirtualAssistant.tsx
- Tasarım: Turuncu/Mavi tema bütünlüğü korunacak.

FAZ 3 (Chatbot) ile devam et.
```

---

### 🔹 PROMPT 5, 6 & 7: Human-in-the-Loop UX, Grid & Yerleşim İyileştirmeleri
* **Analist Gerekçesi:** AI'ın ürettiği ilk UI taslaklarında görülen UX eksikliklerinin (başlıkların kart içine gömülmesi, boş filtre sonuçlarında feedback olmaması, chatbot ikonunun arka planda kaybolması ve asimetrik yerleşim) insan gözüyle tespit edilip düzeltilmesi.

#### Müdahale A: Boş Durum (Empty State) ve Başlık Hiyerarşisi
```text
Beğenmediğim konu şu: Dashboard ekranındaki şablonlarda başlıklar çok belirli değil, şablonun içine gömülmüş şekilde. Burada başlıklar daha ön plana çıkmalı. İkinci konu ise son hesap hareketleri kısmında gelen veya giden sorgulandığında eğer yoksa sonuç çıkmıyor; burada "Son hareket bulunamadı" gibi açık bir boş durum (empty state) dönüşü vermeli.
```

#### Müdahale B: AI Asistanının Görsel Ağırlığı ve Vurgusu
```text
Şöyle bir öneride bulunabilirim: Chatbot için simge background rengiyle aynı olduğu için iyi gözükmüyor. Hem orada bir görsel kontrast yeniliği hem ikonun boyutu artırılmalı. "AI Asistanı" şeklinde bir buton metni eklenerek ikon ve yazı birleştirilmeli. Bu kısmı arayüzde doğrudan öne çıkarmak istiyorum.
```

#### Müdahale C: 3 Sütunlu Dengeli Dashboard Grid Mimarisi
```text
Arayüzdeki temel tasarım mantığı yanlış. Arayüz üçe bölünmeli. Şu anki hesap detaylarının olduğu kısım ortada, sol kısım profil/özet kısmı olacak, sağda ise AI asistanı konumlanmalı. AI asistanı şu an diğer şablonların üstüne taşıyor. Eşitlerken "Hesaplarım" yazısını değil, hesaplarım bölümündeki en üst kart hizasını baz almalısın.
```

---

### 🔹 PROMPT 8: 8 Maddelik Teknik Düzeltme ve Doğrulama Döngüsü
* **Analist Gerekçesi:** Sözleşme ile kod arasındaki son tutarsızlıkların tespit ve düzeltilmesi için sistematik bir kontrol listesi hazırlanmıştır. Yeni özellik veya mimari değişiklik yapmadan, sadece mevcut implementasyondaki kırıkları tamir etmeye odaklı bir prompt.
* **Kullanılan Context:** `OPUS_DUZELTME_PROMPTU.md`

```text
Bu prompt'un amacı SADECE aşağıda listelenen küçük tutarsızlıkları düzeltmek ve 
mevcut akışları doğrulamaktır. Yeni özellik ekleme, mimariyi değiştirme YAPMA.

1. İsim Tutarlılığı (Kritik): "GBank" geçen her yeri "CoreBank" ile değiştir.
2. Gerçekçi IBAN Üretimi: Mod-97 checksum algoritmasına uygun IBAN üretimi, birim testle doğrula.
3. Bildirim Akışının Uçtan Uca Doğrulanması: Kredi başvurusu → bildirim, onay → bildirim, 
   transfer → bildirim akışlarını gerçek API çağrılarıyla test et.
4. Test Kapsamı Netleştirmesi: Deadlock önleme ve idempotency testlerinin varlığını doğrula, 
   eksikse ekle.
5. Loading / Skeleton State Kontrolü: Veri yüklenirken boş beyaz ekran gösteren yerlere 
   loading spinner ekle.
6. Hata Mesajı Senaryolarının Kontrolü: Yetersiz bakiye, geçersiz IBAN, negatif/sıfır tutar 
   senaryolarında kullanıcıya anlaşılır mesaj dönüyor mu kontrol et.
7. Session/Login Kalıcılığı: Sayfa yenilendikten sonra oturum korunuyor mu kontrol et, 
   korunmuyorsa düzelt.
8. README Kapsam Dışı Bölümü: 2FA, WebSocket, çoklu döviz, pagination, rate limiting 
   gerekçeli olarak "Kapsam Dışı" bölümüne ekle.
```

---

### 🔹 PROMPT 9: Sözleşme-Kod Sapma Belgeleme
* **Analist Gerekçesi:** Projenin sözleşmeden bilinçli olarak saptığı noktaların resmi olarak belgelenmesi. Bu, değerlendirme jürisine karşı şeffaflık ve analiz olgunluğu göstergesidir.
* **Kullanılan Context:** `OPUS_SAPMA_BELGELEME_PROMPTU.md`

```text
CoreBank projesi orijinal sözleşmede (PROJECT_PROMPT_FINAL, Kural 10) "Notification modülünün 
REST endpoint'i ve frontend sayfası yoktur" kuralını bilinçli olarak genişletmiştir. Bu sapmanın 
resmi belgelenmesi gerekmektedir. Aşağıdaki formatta sapma raporu hazırlanacaktır:
- Orijinal kural metni
- Sapma tanımı ve kapsamı
- Gerekçe (UX zorunluluğu)
- İnsan analisti onay kaydı
- Sözleşmeye güncelleme notu eklenmesi
```

---

### 🔹 PROMPT 10: İnsan Gözüyle Son UI Düzeltmeleri
* **Analist Gerekçesi:** Ürünün demo-ready olması için analistin ekran bazında gözlemlediği 4 kozmetik/UX sorunun düzeltilmesi.

```text
Şu an gözüme çarpan yerler:
1. Para transferi bölümünde gönderici hesap kısmındaki ok çok sağda, biraz sola alınsa iyi olur
2. Müşteri ekranındaki ve müşteri giriş ekranındaki arka plan rengi aynı olsun ve mat turuncu olsun
3. Arama çubuğunu her yerden kaldıralım
4. Numara eklerken kimlik numarasında olduğu gibi uzunluk kontrolü yapılmalı, 
   20 haneli numara da eklenebiliyor bu olmamalı
```

*(Ek geri bildirim: "Renk mat oldu ama biraz daha koyu yapabilirsin, hafif de daha canlı, yine mata yakın olsun ama biraz daha canlı da olabilir" — Gradient: #C06520 → #D47A30 → #E09545 olarak güncellendi)*

---

## 🔍 3. AI Denetim, Hata ve Müdahale Tablosu

| Tespit Edilen Hata / Eksiklik | AI'ın İlk Davranışı | İnsan Analistin Müdahalesi | Çözüm |
| :--- | :--- | :--- | :--- |
| **Port Çakışması (EACCES 5173)** | Yeni Vite projesini başlatırken eski process'i fark edemedi, hata verdi. | Portu `npx kill-port 5173` ile öldürttü ve dev server'ı temiz portta ayağa kaldırttı. | Temiz local dev ortamı sağlandı. |
| **Git'e node_modules Ekleme** | `.gitignore` olmadan tüm bağımlılıkları Git index'ine eklemeye çalışıp sistemi kilitledi. | Task'ı sonlandırıp `.gitignore` yazdı ve Git index'ini temizleyip commit attı. | Repo boyutu 200MB'dan 1MB'a düşürüldü. |
| **Hesap Hareketleri Boş Durumu** | Filtrelemede işlem yoksa boş beyaz ekran render ediyordu. | Empty-state ("Bu kritere uygun hareket bulunamadı") geri bildirim kuralı yazdırdı. | Kullanıcı dostu UX sağlandı. |
| **Asistan UI Asimetrisi** | Chatbot penceresini sayfa içeriğinin üzerine rastgele bindirdi. | Sayfayı 3 sütunlu CSS Grid'e böldürüp sabit asistan paneline dönüştürttü. | Modern FinTech dashboard dengesi kuruldu. |
| **Sözleşme-Kod Çelişkisi (Kural 10)** | Orijinal sözleşme "bildirim modülü olmayacak" derken, v2.0 fazında bildirim modülü eklendi; bu çelişki fark edilmeden kod tabanında kaldı | Şartname denetimi sırasında tespit edildi; modülün UX değeri nedeniyle korunmasına, sözleşmenin bu kararı yansıtacak şekilde güncellenmesine karar verildi | Kod ile sözleşme arasındaki tutarsızlık giderildi, karar gerekçeli şekilde belgelendi |
| **IbanGenerationTest Paket Erişim Hatası** | Test sınıfı `com.corebank.account` paketinde oluşturuldu; `generateIban()` package-private erişimli olduğu için derleme hatası verdi | Test sınıfı `com.corebank.account.application` paketine taşındı | Test derleme hatası çözüldü, 36/36 backend test geçiyor |
| **Frontend Test Türkçe Karakter Uyumsuzluğu** | Test beklentileri ASCII karakter kullanıyordu (`Alici`, `basvurusu`) | Türkçe karakterler ile düzeltildi (`Alıcı`, `başvurusu`) | 11/11 frontend test geçiyor |
| **Transfer Select Ok Pozisyonu** | Dropdown ok simgesi sağa yapışık duruyordu | `pr-10` padding eklenerek düzeltildi | UX iyileştirmesi |
| **Arka Plan Renk Tutarsızlığı** | Login ve dashboard ekranları farklı arka plan renklerine sahipti | `index.css` body gradient birleştirildi (#C06520 → #D47A30 → #E09545) | Tutarlı marka kimliği |
| **Telefon Uzunluk Kontrolü Eksik** | 20+ haneli telefon numarası girilebiliyordu | Zod `max(11)` + HTML `maxLength={11}` eklendi | Veri doğrulama iyileştirmesi |

---

## 🛠️ 4. AI Araç Ekosistemi ve Çapraz Model Kullanımı

Projede tek bir AI modeline bağımlı kalınmamış; farklı modeller farklı görevlerde kullanılarak çapraz kontrol ve doğrulama sağlanmıştır:

| Araç / Model | Kullanım Alanı | Seçim Gerekçesi |
| :--- | :--- | :--- |
| **Claude Opus 4.6** (Claude Code CLI) | Ana geliştirme: kodlama, test yazma, refactoring, migration, doküman üretimi | Derin bağlam penceresi, karmaşık multi-file düzenleme yeteneği |
| **Claude 3.5 Sonnet** (Claude Code CLI) | Hızlı fix'ler, küçük düzeltmeler, doküman revizyonları | Daha hızlı yanıt, basit görevlerde maliyet-verimli |
| **Gemini / GPT** (Çapraz kontrol) | Sözleşme denetimi, hata tespiti, doküman tutarlılık analizi | Farklı bir model perspektifinden bağımsız gözden geçirme; AI halüsinasyonlarını yakalamak için ikinci bir göz |
| **İnsan Analist** | Mimari kararlar, UI/UX tasarım, güvenlik politikaları, prompt mühendisliği, nihai onay | Tüm kritik kararların sahibi; AI önerilerini değerlendiren ve yönlendiren otorite |

**Çapraz Model Denetimi Örneği:** Doküman seti üretildikten sonra farklı bir AI modeli ile tutarlılık kontrolü yapılmıştır. Bu kontrol sonucunda Prompt 8 içeriğinin gerçek dosyayla eşleşmediği, test sayısı geçmişinde çelişki olduğu ve Notification modülü köken anlatısında tutarsızlık olduğu tespit edilmiştir. Bu, tek model bağımlılığının risklerini ve çapraz denetimin değerini somut olarak kanıtlamaktadır.

---

## 🎯 5. Sonuç ve Değerlendirme

Bu çalışma günlüğü; projede AI'ın etkin bir geliştirme ortağı olarak kullanıldığını, ancak tüm kritik kararların insan analist tarafından verildiğini belgeler. Context Engineering ile AI'ın halüsinasyon riski minimize edilmiş, Human-in-the-Loop döngüleri ile her çıktı insan tarafından doğrulanmıştır. Çapraz model denetimi, tek model bağımlılığının yaratacağı kör noktaları ortadan kaldırmıştır.

Proje; Değerlendirme Kriterleri (Bölüm 29.12) çerçevesinde Analiz Kalitesi (%20), Dokümantasyon (%20) ve AI Kullanım Olgunluğu (%20) alanlarını kapsamaktadır.
