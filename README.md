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

### 3. Frontend Çalıştırma

```bash
cd frontend
npm install
npm run dev
```

Frontend `http://localhost:5173` adresinde çalışır.

## Demo Kullanıcıları

| Kullanıcı | Email | Şifre | Rol | Durum |
|---|---|---|---|---|
| Staff | staff@corebank.com | password123 | STAFF | - |
| Onaylı Müşteri | customer@corebank.com | password123 | CUSTOMER | KYC: Onaylı, Bakiye: 5.000 TRY |
| Bekleyen Müşteri | pending@corebank.com | password123 | CUSTOMER | KYC: Beklemede |

## Test Komutları

### Backend Testleri

```bash
cd backend
./mvnw test
```

Testler Testcontainers ile PostgreSQL kullanır. Docker'ın çalışıyor olması gerekir.

### Frontend Testleri

```bash
cd frontend
npm run test
```

### Frontend Type Check ve Build

```bash
cd frontend
npm run typecheck
npm run build
```

## Proje Yapısı

```
backend/     - Spring Boot 3.x, Java 21, Maven
frontend/    - React 19, TypeScript, Vite, Tailwind CSS
```

### Backend Modülleri

- **auth** - Kayıt, giriş, JWT token yönetimi
- **customer** - Müşteri kaydı ve KYC onay süreci
- **account** - Hesap yönetimi, otomatik hesap açma
- **transfer** - Para transferi, idempotency, concurrency kontrolü
- **loan** - Kredi başvurusu, AI risk değerlendirmesi, personel onayı
- **notification** - Event-driven bildirim sistemi (yalnızca backend)

## Gelecek İyileştirmeler

- Gerçek AI sağlayıcısı entegrasyonu (AiAssessmentClient arayüzü hazır)
- Transaction history ve pagination
- E-posta/SMS bildirim entegrasyonu
- Refresh token mekanizması
- Detaylı audit log
- Rate limiting
- API dokümantasyonu (OpenAPI/Swagger)
