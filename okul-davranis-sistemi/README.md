# Davranış Takip — Okul Ödül ve Disiplin Sistemi (HTML/PWA + Android APK + VDS API)

Türkiye'deki liselerde öğrencilerin olumlu/olumsuz davranışlarını ödül ve ceza puanlarıyla takip etmek için hazırlanmış, **çevrimdışı öncelikli (offline-first)** HTML/PWA web uygulaması, **e-Okul Excel/PDF içe aktarıcısı**, **VDS Backend API sunucusu** ve **Android APK (Capacitor)** paketleme yapısıdır.

## Önemli Güvenlik Notu (`backdoor` vs `backend/API`)
- İstek metninde geçen *"backdoor"* ifadesi genellikle *"backend / API bağlantısı"* ile karıştırılır.
- **Backdoor (arka kapı)** yetkisiz/gizli erişim anlamına gelir ve güvenlik riski oluşturacağı için **eklenmemiştir**.
- Bunun yerine verilerinizi VDS sunucunuza güvenle kaydetmeniz için **Bearer Token / API Key korumalı REST API (`server/server.js`)** hazırlanmıştır.

---

## 1. HTML / Web Olarak Kullanım
Kurulum gerekmeden doğrudan `public/index.html` dosyasını tarayıcıda açabilir veya herhangi bir web sunucusunda (Nginx, Caddy, VDS vb.) `public/` klasörünü yayınlayabilirsiniz.

Öne çıkan özellikler:
- **Ana Sayfa**: Bugünün hareketleri, Bu Ay / Tüm Yıl davranış bilançosu, sınıf bazlı net puan çubukları, ilk 5 liderlik tablosu ve canlı kayıt akışı.
- **Hızlı Puan Ver (Alt ortadaki `+` butonu)**: 10 saniyede öğrenci seçimi → ödül/ceza → 21 özelleştirilebilir kategori → puan değeri → isteğe bağlı not.
- **Öğrenciler**: Arama, sıralama, sınıf/şube filtreleri, pozitif/negatif net filtresi, öğrenci profili, arşivleme, düzenleme ve CSV/Excel dışa aktarma.
- **e-Okul Öğrenci İçe Aktarma**: `.xlsx`, `.xls`, `.csv` ve `.pdf` dosyalarını 3 adımlı sihirbazla (Dosya Seçimi → Önizleme & Mükerrer Kontrolü → Sonuç Raporu) yükleme ve örnek Excel şablonu indirme.
- **Raporlar**: Öğrenci, Sınıf/Şube, Okul Genel, Öğretmen Aktivite, Kategori/Kural ve Tarih Aralığı raporları; A4 yazdırma/PDF ve CSV dışa aktarma.
- **Yönetim**: VDS Sunucu & API ayarları, davranış kategorileri yönetimi, okul ayarları, JSON yedekleme/geri yükleme ve denetim kütüğü.

---

## 2. VDS Sunucu (Backend API) Kurulumu
VDS sunucunuzda **Node.js 18+** veya **Docker** kurulu olmalıdır.

### Yöntem A: Node.js ile
```bash
cd server
cp .env.example .env
# .env dosyasında güçlü bir API_KEY belirleyin (ör: openssl rand -hex 32)
npm install
npm start
```

### Yöntem B: Docker Compose ile
```bash
cd server
cp .env.example .env
# .env dosyasını düzenleyin
docker compose up -d --build
```

> **HTTPS Önerisi:** Gerçek okul kullanımında KVKK ve veri güvenliği açısından VDS önünde Nginx/Caddy + Let's Encrypt ile **HTTPS** kullanmanız önerilir.

### Uygulamayı VDS'ye Bağlama
1. Uygulamada **Yönetim → VDS Sunucu & API** sekmesini açın.
2. `VDS Sunucu API Adresi` alanına örneğin `https://api.okulunuz.com` veya `http://SUNUCU_IP:3001` yazın.
3. `.env` dosyasındaki `API_KEY` değerini girin.
4. **Bağlantıyı Test Et** ve ardından **Verileri VDS'ye Gönder** butonuna basın.
5. İsterseniz **Otomatik VDS Eşitleme** kutusunu işaretleyin.

---

## 3. Android APK Oluşturma (Capacitor)
Node.js + Android Studio kurulu bir bilgisayarda proje kök klasöründe şu komutları çalıştırın:

```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```

Android Studio açıldığında **Build → Build Bundle(s) / APK(s) → Build APK(s)** menüsünden `.apk` dosyanızı üretebilirsiniz.

> Alternatif olarak projeyi HTTPS ile yayınladıktan sonra **PWABuilder** kullanarak da doğrudan APK paketi oluşturabilirsiniz (`public/manifest.json` ve `public/sw.js` hazırdır).

---

## 4. e-Okul Excel / PDF İçe Aktarma Notu
- e-Okul'dan indirilen **Excel (`.xlsx`/`.xls`)**, **CSV** ve metin tabanlı **PDF** sınıf listeleri doğrudan cihazınızda (tarayıcı içinde) işlenir.
- PDF listelerinde sınıf/şube başlığı otomatik algılanamazsa Adım 1'deki **Varsayılan Sınıf/Şube** alanı kullanılır.
- Aynı okul numarasına sahip öğrenciler önizleme ekranında **Mükerrer** olarak işaretlenir ve istenirse atlanır.
