# CoreBank

Kurumsal bankacılık işlemlerini yöneten full-stack web uygulaması. Spring Boot backend ve React frontend ile müşteri yönetimi, KYC onay süreçleri, para transferi ve AI destekli kredi değerlendirme işlemlerini kapsar.

## Ön Gereksinimler

- Java 21
- Node.js 20+
- Docker (PostgreSQL için)
- Maven

## Kurulum ve Çalıştırma

### 1. PostgreSQL Başlatma

```bash
docker-compose up -d
```

### 2. Backend Çalıştırma

```bash
cd backend
./mvnw spring-boot:run
```

Backend `http://localhost:8080` adresinde çalışır.

### 3. Müşteri Uygulaması (frontend-customer)

```bash
cd frontend-customer
npm install
npm run dev
```

Müşteri uygulaması `http://localhost:5173` adresinde çalışır.

### 4. Personel Paneli (frontend-staff)

```bash
cd frontend-staff
npm install
npm run dev
```

Personel paneli `http://localhost:5174` adresinde çalışır.

## Demo Kullanıcıları

| Kullanıcı | Email | Şifre | Rol | Uygulama | Durum |
|---|---|---|---|---|---|
| Staff | staff@corebank.com | password123 | STAFF | localhost:5174 | - |
| Onaylı Müşteri | customer@corebank.com | password123 | CUSTOMER | localhost:5173 | KYC: Onaylı, Bakiye: 5.000 TRY |
| Bekleyen Müşteri | pending@corebank.com | password123 | CUSTOMER | localhost:5173 | KYC: Beklemede |

## Test Komutları

### Backend Testleri

```bash
cd backend
./mvnw test
```

Testler Testcontainers ile PostgreSQL kullanır. Docker'ın çalışıyor olması gerekir.

### Frontend Testleri

```bash
cd frontend-customer
npm run test

cd frontend-staff
npm run test
```

### Frontend Type Check ve Build

```bash
cd frontend-customer
npm run typecheck
npm run build

cd frontend-staff
npm run typecheck
npm run build
```

## Proje Yapısı

```
backend/           - Spring Boot 3.x, Java 21, Maven
frontend-customer/ - React 19, TypeScript, Vite, Tailwind CSS (Müşteri uygulaması, port 5173)
frontend-staff/    - React 19, TypeScript, Vite, Tailwind CSS (Personel paneli, port 5174)
```

### Backend Modülleri

- **auth** - Kayıt, giriş, JWT token yönetimi
- **customer** - Müşteri kaydı ve KYC onay süreci
- **account** - Hesap yönetimi, otomatik hesap açma
- **transfer** - Para transferi, idempotency, concurrency kontrolü
- **loan** - Kredi başvurusu, AI risk değerlendirmesi, personel onayı
- **notification** - Event-driven bildirim sistemi (yalnızca backend)

## Kapsam Dışı Bırakılanlar

3 günlük geliştirme süresinde öncelik finansal bütünlük, concurrency güvenliği ve AI-insan yetki ayrımı gibi kritik konulara verilmiştir. Aşağıdaki özellikler bilinçli olarak kapsam dışı bırakılmıştır:

- **2FA (İki Faktörlü Doğrulama):** Giriş akışı JWT tabanlı tek faktörlü kimlik doğrulama ile çalışır.
- **WebSocket / SSE Gerçek Zamanlı Bildirim:** Bildirimler polling (React Query `refetchInterval`) ile güncellenir; sunucu-push mekanizması yoktur.
- **Çoklu Para Birimi / Döviz Kuru:** Tüm hesaplar ve transferler yalnızca TRY cinsindendir.
- **Sayfalama (Pagination):** Hesap hareketleri ve bildirim listeleri sayfalama olmadan döner.
- **Gelişmiş Rate Limiting / Brute-Force Koruması:** API düzeyinde istek sınırlaması uygulanmamıştır.

## Gelecek İyileştirmeler

- Gerçek AI sağlayıcısı entegrasyonu (AiAssessmentClient arayüzü hazır)
- Transaction history ve pagination
- E-posta/SMS bildirim entegrasyonu
- Refresh token mekanizması
- Detaylı audit log
- Rate limiting
- API dokümantasyonu (OpenAPI/Swagger)
