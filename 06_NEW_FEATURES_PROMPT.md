# CoreBank v2.0 Enterprise Feature Expansion & Architectural Specification

## 1. Executive Summary & Context
CoreBank projesi; Java 21, Spring Boot 3.3.2, PostgreSQL 16 ve bağımsız iki React 19 / TypeScript / Tailwind CSS (`frontend-customer`, `frontend-staff`) arayüzü ile çalışan, modüler monolit mimaride bir bankacılık çekirdeğidir (Core Banking Engine).

Mevcut sistemin kararlılığını, JWT RBAC güvenlik katmanını, Idempotency ve Concurrency (Pessimistic Lock) mekanizmalarını **kesinlikle bozmadan**, sistemi kurumsal seviyeye taşıyacak 4 yeni yetenek eklenecektir.

---

## 2. Architectural Mandates & Invariant Rules
1. **Module Isolation:** Modüller arası veritabanı seviyesinde çapraz erişim yasaktır. Domain olayları `ApplicationEventPublisher` ile haberleşmelidir.
2. **Backward Compatibility:** Mevcut 15 backend ve 11 frontend entegrasyon testi kırılmamalı, yeni özellikler için bağımsız test suite'leri yazılmalıdır.
3. **Design System Adherence:**
   - `frontend-customer`: Turuncu (Orange/Amber) ana tema, floating white cards, pill-shaped (`rounded-full`) kontroller, modern micro-interactions.
   - `frontend-staff`: Kurumsal Slate/Blue tema, veri yoğun (data-dense) tablolar, grafikler ve dashboard odaklı admin UI.
4. **Zero Third-Party Dependency for AI:** Chatbot ve AI asistanı harici ücretli API anahtarı (OpenAI vb.) gerektirmemeli; context-aware kural motoru (rule-based intent engine) ve backend state projeksiyonu ile çalışmalıdır.

---

## 3. Feature Specifications

### FEATURE 1: Transaction Ledger & Account Statements (Hesap Hareketleri)

#### A. Backend Specification (`account` & `transfer` modules)
* **Veritabanı Tablosu:** `transactions`
  ```sql
  CREATE TABLE transactions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      account_id UUID NOT NULL REFERENCES accounts(id),
      type VARCHAR(20) NOT NULL, -- 'DEBIT' (Çıkış) veya 'CREDIT' (Giriş)
      amount NUMERIC(15, 2) NOT NULL,
      balance_after NUMERIC(15, 2) NOT NULL,
      description VARCHAR(255),
      reference_id VARCHAR(100), -- Transfer ID veya Kredi ID referansı
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX idx_transactions_account_created ON transactions(account_id, created_at DESC);
  ```
* **Domain Integration:** 
  - `TransferService.executeTransfer` işleminde gönderen hesap için `DEBIT`, alıcı hesap için `CREDIT` kaydı aynı veritabanı transaction'ı içinde atomik olarak yazılmalıdır.
  - Kredi onaylandığında (`LoanApprovedEvent`) hesaba para aktarılırken `CREDIT` kaydı üretilmelidir.
* **REST API:**
  - `GET /api/v1/accounts/{accountId}/transactions`
  - Response DTO: `List<TransactionResponse>` (id, type, amount, balanceAfter, description, createdAt)
  - Security: Yalnızca hesabın sahibi olan `CUSTOMER` veya `STAFF` rolü erişebilir.

#### B. Frontend Implementation (`frontend-customer`)
* **Dashboard Entegrasyonu:** `DashboardPage.tsx` altına "Son Hesap Hareketleri" bileşeni.
* **UI Detayları:**
  - `CREDIT` işlemleri için yeşil `+` badge ve yukarı/içeri ok ikonu.
  - `DEBIT` işlemleri için kırmızı `-` badge ve dışarı ok ikonu.
  - Tarih, saat, açıklama ve işlem sonrası bakiye detayları.
  - Arama ve işlem tipine göre filtreleme (Tümü / Gelen / Giden).

---

### FEATURE 2: Context-Aware Virtual Banking Assistant (Akıllı Asistan)

#### A. Frontend Architecture (`frontend-customer`)
* **Bileşen:** `src/components/VirtualAssistant.tsx` (Tüm müşteri sayfalarında sağ altta yüzen widget).
* **UI/UX Tasarımı:**
  - Sağ altta parlayan turuncu asistan butonu (`fixed bottom-6 right-6`).
  - Tıklandığında açılan, glassmorphism detaylı, başlığında "CoreBank Akıllı Asistan" yazan interaktif sohbet penceresi.
  - Mesajlaşma animasyonları, "Yazıyor..." (Typing indicator) efekti ve zaman damgaları.
* **Intent Matching & State Projeksiyonu:**
  - Harici LLM gerektirmeyen, istemci tarafı Intent/Regex motoru:
    - `bakiye|param|ne kadar`: Aktif hesabın güncel bakiyesini formatlanmış olarak sunar.
    - `iban|hesap no`: Müşterinin IBAN bilgisini tek tıkla kopyalanabilir butonla verir.
    - `kredi|başvuru|durum`: En son yapılan kredi başvurusunun AI risk skoru ve onay durumunu özetler.
    - `transfer|para gönder`: Doğrudan Transfer sayfasına yönlendiren hızlı aksiyon butonu sunar.
  - **Quick Action Pills:** Sohbet açıldığında kullanıcının tıklayabileceği hazır soru hapları ("Bakiyemi Göster", "Kredi Durumum", "IBAN Kopyala").

---

### FEATURE 3: Executive Analytics & Risk Observability Dashboard (Personel Paneli)

#### A. Backend Aggregation Endpoint (`loan` & `customer` modules)
* **REST API:** `GET /api/v1/staff/analytics/summary`
* **Response Payload:**
  ```json
  {
    "totalCustomers": 120,
    "pendingKycCount": 8,
    "approvedKycCount": 112,
    "totalLoanApplications": 45,
    "totalApprovedLoanVolume": 1850000.00,
    "riskDistribution": {
      "LOW": 20,
      "MEDIUM": 18,
      "HIGH": 7
    },
    "loanStatusSummary": {
      "AI_REVIEWED": 5,
      "APPROVED": 32,
      "REJECTED": 8
    }
  }
  ```

#### B. Frontend Implementation (`frontend-staff`)
* **Kütüphane:** `recharts` veya `chart.js`
* **Yeni Sayfa:** `StaffDashboardPage.tsx` (`/staff/dashboard` ana karşılama sayfası).
* **Görselleştirmeler:**
  - **KPI Kartları:** Toplam Kredi Hacmi (TRY), Bekleyen KYC Kuyruğu, Onay Bekleyen Riskli Krediler.
  - **Risk Dağılımı (Donut Chart):** LOW (Yeşil), MEDIUM (Sarı), HIGH (Kırmızı) risk pasta grafiği.
  - **Başvuru Durum Analizi (Bar Chart):** AI_REVIEWED, APPROVED, REJECTED hacimleri.
  - **Hızlı Aksiyon Tablosu:** Acil inceleme gerektiren son 5 yüksek riskli kredi başvurusu.

---

### FEATURE 4: Real-time Event Streaming Engine (SSE / Server-Sent Events)

#### A. Backend Real-time Pipeline (`notification` module)
* **Mekanizma:** `SseEmitter` havuzu ile kullanıcı bazlı bağlantı yönetimi.
* **REST Endpoint:** `GET /api/v1/notifications/stream`
* **Event Dinleyicileri (`NotificationEventListener`):**
  - `LoanApprovedEvent` / `LoanRejectedEvent` -> İlgili müşterinin aktif SSE kanalına anlık JSON payload gönderir.
  - `TransferCompletedEvent` -> Alıcı müşteriye anlık "Hesabınıza X TL geldi" bildirimi gönderir.
  - `CustomerApprovedEvent` -> Müşteriye "KYC hesabınız onaylandı" bildirimi iletir.

#### B. Frontend Real-time Integration
* `frontend-customer` ve `frontend-staff` içinde `useNotificationStream` hook'u.
* Arka planda gelen event'leri yakalayıp sayfayı yenilemeden sağ üstten zengin Toast bildirimleri tetikleme.
* Header'a bir "Bildirim Çanı" (Notification Bell) ikonu ve açılır son 5 bildirim listesi.

---

## 4. Phased Implementation Plan (Adım Adım Uygulama)

Opus bu geliştirmeleri yaparken şu sıralamayı izlemelidir:

```
[FAZ 1: LEDGER]  
  Backend Migration (V4__create_transactions.sql) -> Domain Event Listener -> Transaction API -> Customer UI Table

[FAZ 2: ANALYTICS]
  Staff Analytics Service -> REST Controller -> frontend-staff 'recharts' Dashboard Entegrasyonu

[FAZ 3: CHATBOT]
  frontend-customer VirtualAssistant.tsx -> State Entegrasyonu -> Quick Action Pills

[FAZ 4: SSE ENGINE]
  Backend SseEmitter Service -> Event Push Entegrasyonu -> Frontend SSE EventSource Listener & Toasts
```

---

## 5. Verification & Definition of Done (DoD)
- [ ] `./mvnw.cmd clean test` komutu tüm yeni ve eski testleri (15+ test) başarıyla geçer.
- [ ] `frontend-customer` ve `frontend-staff` projelerinde `npm run test` ve `npm run build` sıfır hata ile tamamlanır.
- [ ] Transfer yapıldığında her iki kullanıcının da hareketler tablosunda doğru `DEBIT`/`CREDIT` kayıtları görünür.
- [ ] Personel panelinde grafikler canlı API verisiyle render edilir.
- [ ] Asistan penceresinde "Bakiyem" yazıldığında doğru bakiye dinamik olarak gösterilir.
