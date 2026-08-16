CoreBank projesinin müşteri uygulamasının (frontend-customer) arayüz tasarımını tamamen yenilenmesini istiyorum. Hiçbir işlevselliği (React Router, API çağrıları, State yönetimi, form validasyonları) BOZMADAN, sadece görsel tasarımı değiştir. Mevcut testlerin hepsi geçmeye devam etmeli.

Tasarım referansı: Ziraat Bankası İnternet Şubesi (ziraatbank.com.tr) giriş sayfasındaki "Tam ekran düz renk arka plan + üzerinde süzülen beyaz kartlar" konsepti. Ancak renk teması KIRMIZI değil TURUNCU (Orange) olacak.

## GENEL TASARIM MİMARİSİ

### 1. Sayfa Arka Planı (Her Sayfada Geçerli)
- Sayfanın tamamı (`min-h-screen`) güçlü bir turuncu gradient ile kaplanacak: `background: linear-gradient(135deg, #EA580C 0%, #F97316 50%, #FB923C 100%)` (Tailwind karşılığı: `from-orange-600 via-orange-500 to-orange-400`).
- Bu düz turuncu arka planın üzerine CSS ile çok hafif (`opacity: 0.05-0.08`) geometrik bir desen (pattern) ekle. Örneğin: tekrarlanan küçük elmas şekilleri, ince çapraz çizgiler veya hafif dalga deseni. Bu desen sayfanın "boş duvar" gibi durmasını engelleyecek, arka plana derinlik ve doku katacak. Bunu CSS `background-image` ile SVG pattern olarak uygula.
- Arka plan deseni sabit (`fixed`) olsun, sayfa kaydırıldığında (scroll) desen hareket etmesin.

### 2. Header / Üst Menü Çubuğu (Layout.tsx)
- Sayfanın en üstünde tam genişlikte (`w-full`) BEMBEYAZ (`bg-white`) bir başlık şeridi olacak.
- Bu beyaz şeridin alt kenarında çok ince (1px) ve hafif turuncu bir border veya çok yumuşak bir gölge (`shadow-md`) olacak ki turuncu arka plandan net şekilde ayrılsın.
- Sol tarafta "CoreBank" logosu/yazısı turuncu renkte (`text-orange-600 font-bold text-2xl`) yer alacak.
- Sağ tarafta navigasyon linkleri (Dashboard, Profil, Transfer, Krediler) beyaz şeridin üzerinde koyu gri (`text-gray-700`) yazılacak. Hover durumunda turuncu renge (`hover:text-orange-600`) geçiş yapacak ve altlarında ince turuncu bir çizgi (underline) animasyonla belirip kaybolacak.
- En sağda "Çıkış Yap" butonu sade, outline (çerçeveli) stilde olacak: `border border-orange-500 text-orange-600 rounded-full px-4 py-2 hover:bg-orange-500 hover:text-white transition-all duration-300`.

### 3. İçerik Kartları (Tüm Sayfalarda)
- Login formu, Dashboard bilgileri, Transfer formu, Kredi başvuru formu gibi TÜM ana içerik blokları, o devasa turuncu arka planın üzerinde süzülen (floating) BEYAZ kartlar olacak.
- Kart stilleri: `bg-white rounded-2xl shadow-2xl p-8 max-w-lg mx-auto` (Login için) veya `max-w-4xl` (Dashboard gibi geniş sayfalar için).
- Kartların kenarlarında border YOK, sadece güçlü bir gölge (`shadow-2xl`) ile turuncu arka plandan ayrışacaklar.
- Kartların içindeki başlıklar: `text-gray-900 font-bold text-2xl mb-6`.
- Kartların içindeki açıklama metinleri: `text-gray-500 text-sm`.

### 4. Form Elemanları (Input, Select, Textarea)
- TÜM input alanları "Pill-shaped" (hap şekilli / tam yuvarlak kenarlı) olacak: `w-full rounded-full border border-gray-300 px-5 py-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition-all duration-200`.
- Placeholder rengi: `placeholder-gray-400`.
- Label'lar input'ların üstünde küçük ve açık gri: `text-gray-500 text-sm font-medium mb-1 block`.
- Select (dropdown) elemanları da aynı pill-shaped stilde olacak.
- Input'lar arasında yeterli boşluk (`space-y-5` veya `mb-5`) bırak.

### 5. Butonlar
- Ana (Primary) Butonlar: `w-full rounded-full bg-gray-900 text-white font-semibold py-3 px-6 hover:bg-gray-800 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300`. (Arka plan turuncusu ile kontrast oluşturacak koyu/siyah ton).
- İkincil (Secondary) Butonlar: `rounded-full border-2 border-orange-500 text-orange-600 font-semibold py-3 px-6 bg-transparent hover:bg-orange-500 hover:text-white transition-all duration-300`.
- Butonların tümünde hover'da hafif yukarı kalkma efekti (`hover:-translate-y-0.5`) ve gölge artışı (`hover:shadow-lg`) olacak.

### 6. Login Sayfası (LoginPage.tsx - Özel Tasarım)
- Login sayfasında Header OLMAYACAK (kullanıcı henüz giriş yapmadı).
- Tam ekran turuncu gradient arka plan.
- Sayfanın tam ortasında (`flex items-center justify-center min-h-screen`) beyaz bir login kartı süzülecek.
- Kartın en üstünde "CoreBank" logosu/yazısı büyük ve turuncu (`text-orange-600 text-3xl font-bold text-center mb-2`).
- Altında "İnternet Şubemize Hoş Geldiniz" veya "Hesabınıza Giriş Yapın" gibi bir alt başlık (`text-gray-400 text-center text-sm mb-8`).
- Email ve Şifre input'ları pill-shaped.
- "Giriş Yap" butonu koyu/siyah tonda, tam genişlikte, pill-shaped.
- Kartın altında "Hesabınız yok mu? Kayıt Ol" linki turuncu renkte (`text-orange-500 hover:text-orange-700`).

### 7. Register Sayfası (RegisterPage.tsx)
- Login ile aynı tam ekran turuncu arka plan + ortada beyaz kart konsepti.
- Formdaki tüm alanlar (Ad Soyad, Email, Şifre, TC Kimlik, Telefon, Aylık Gelir) pill-shaped input'larla dikey sıralanacak.

### 8. Dashboard Sayfası (DashboardPage.tsx)
- Beyaz kartın içinde müşterinin bakiyesi büyük ve kalın fontla gösterilecek (`text-4xl font-bold text-gray-900`).
- IBAN numarası daha küçük ve açık gri (`text-gray-500 text-sm font-mono tracking-wider`).
- Eğer birden fazla bilgi bloğu varsa (bakiye, hesap bilgileri vb.) bunlar ayrı ayrı beyaz mini-kartlara (`bg-gray-50 rounded-xl p-4`) bölünebilir.

### 9. Transfer ve Kredi Sayfaları
- Formlar beyaz kartların içinde, pill-shaped input'larla, yukarıdaki kurallara uygun şekilde tasarlanacak.
- Başarı/Hata mesajları (Toast) turuncu temaya uygun olacak: Başarı için yeşil, hata için kırmızı tonlar.

### 10. Responsive (Mobil Uyumluluk)
- Kartlar mobilde tam genişliğe yakın (`mx-4` veya `mx-2`) açılacak.
- Header mobilde hamburger menü veya yatay scroll olabilir.
- Input ve buton boyutları mobilde dokunma (touch) için yeterli büyüklükte kalacak (`py-3` minimum).

## ÖNEMLİ KURALLAR
- `frontend-staff` klasörüne KESİNLİKLE DOKUNMA. Sadece `frontend-customer` üzerinde çalış.
- Mevcut React bileşen yapısını (component structure), prop'ları ve state mantığını DEĞIŞTIRME. Sadece Tailwind CSS class'larını ve index.css'i güncelle.
- Mevcut testlerin hepsinin geçtiğinden emin ol.
- `tailwind.config.js` dosyasında gerekirse orange renk paletini extend et.
