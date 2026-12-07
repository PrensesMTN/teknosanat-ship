# TeknoSanat Akademi — Kurulum, Yayınlama ve Hosting Taşıma Rehberi

Bu proje **konum ve sunucu bağımsız** (`base: './'` + runtime `config/site-config.json`) olarak tasarlanmıştır. TeknoSanat Akademi bu paketi ister kendi ana domainine, ister bir alt domaine (`gemi.teknosanatakademi.com`), ister bir alt klasöre (`teknosanatakademi.com/gemi/`) veya bulut sağlayıcılarına (Cloudflare Pages, Netlify, Vercel, Docker) kod değiştirmeden kurabilir.

---

## 1. Güvenli Yönetici Kurulumu (`#/dashboard`)

Repoda **hiçbir varsayılan şifre, token veya API anahtarı saklanmaz**. Public ortama çıkarken yönetim paneli varsayılan olarak kilitlidir ve iki yöntemden biriyle aktifleştirilir:

### Yöntem A: Build Ortam Değişkeni (Önerilen — CI/CD / Cloudflare / Netlify / Vercel)
1. Yerelde tuzlanmış şifre özeti üretin:
   ```bash
   npm run hash-password
   ```
2. Çıktıdaki `v2:<salt>:<hash>` değerini hosting panelinizin Environment Variables (veya `.env.local`) içine `VITE_ADMIN_PASSWORD_HASH` olarak ekleyin.

### Yöntem B: Runtime `config/site-config.json` (cPanel / Statik Hosting)
1. Yerelde `npm run dev` açıp `http://localhost:3000/#/dashboard` ekranındaki **İlk Kurulum** formundan şifrenizi belirleyin (veya `npm run hash-password` çıktısını `public/config/site-config.json` → `security.adminPasswordHash` alanına yapıştırın).
2. Güncel `site-config.json` dosyasını sunucudaki `config/site-config.json` içine yükleyin.

> **Not:** `VITE_ADMIN_PASSWORD_HASH` veya `adminPasswordHash` tanımlanmamışsa `localhost` dışındaki tüm domainlerde yönetim paneli otomatik kilitli kalır.

---

## 2. Hosting Seçenekleri

### Seçenek A: cPanel / Plesk / Apache / Nginx / Paylaşımlı Hosting (En Hızlı Teslim)
1. `npm run build` komutunu çalıştırın (veya GitHub Releases üzerinden `teknosanat-ship-portable.zip` paketini indirin).
2. `dist/` klasörünün içindeki tüm dosya ve klasörleri (`index.html`, `assets/`, `config/`, `models/`, `draco/`, `scans/`) sunucudaki hedef klasöre yükleyin:
   - Alt domain için: `public_html/gemi/` (DNS'ten A/CNAME kaydı ile `gemi.teknosanatakademi.com`)
   - Alt klasör için: `public_html/gemi/` (`https://teknosanatakademi.com/gemi/`)
3. Göreli yol mimarisi sayesinde ekstra `.htaccess` veya sunucu kuralı gerekmeden çalışır.

### Seçenek B: Cloudflare Pages / Netlify / Vercel
1. GitHub reposunu bağlayın.
2. Build ayarlarını girin:
   - **Build command:** `npm run build`
   - **Publish / Output directory:** `dist`
   - **Environment Variable:** `VITE_ADMIN_PASSWORD_HASH` (`npm run hash-password` çıktısı)
3. Panelden **Custom Domain** olarak `gemi.teknosanatakademi.com` ekleyin ve DNS sağlayıcınızda gösterilen `CNAME` kaydını tanımlayın.

### Seçenek C: Docker / Nginx
```dockerfile
FROM nginx:alpine
COPY dist/ /usr/share/nginx/html/
EXPOSE 80
```

### Seçenek D: GitHub Pages (Ücretsiz Otomatik Yayın)
1. Repo ayarlarından **Settings → Pages → Build and deployment → Source** seçeneğini **GitHub Actions** yapın.
2. Yönetim panelini (`#/dashboard`) açmak için **Settings → Secrets and variables → Actions** bölümüne `VITE_ADMIN_PASSWORD_HASH` adıyla `npm run hash-password` çıktısını ekleyin (eklenmezse ziyaretçi sitesi çalışır, yönetim paneli kilitli kalır).
3. `main` dalına her push'ta `.github/workflows/pages.yml` siteyi otomatik yayınlar (isterseniz **Actions → Deploy to GitHub Pages → Run workflow** ile manuel tetikleyebilirsiniz).

---

## 3. Sunucu / Medya Taşıma ve Kalıcı Kayıt (Dashboard Üzerinden)

Dashboard içindeki **Sunucu & Hosting** sekmesinden iki kritik ayarı kod derlemeden değiştirebilirsiniz:

### A) Medya / CDN Sunucu Adresi (`Asset Base URL`)
Büyük boyutlu gerçek mekan taramaları (`.glb` / 360° panoramalar) eklendiğinde bunları Cloudflare R2, AWS S3 veya ayrı bir medya sunucusuna (`https://assets.teknosanatakademi.com`) yükleyebilirsiniz.
- Dashboard → **Sunucu & Hosting** → **Medya & CDN Sunucu Adresi** alanına yeni URL'yi yazın.
- Göreli yol kullanan tüm modeller (`models/spaceship_hull.glb`, `scans/hangar.glb`) anında yeni sunucudan çekilir.
- Medya sunucusunda tarayıcı erişimi için `Access-Control-Allow-Origin: *` (CORS) açık olmalıdır.

### B) Depolama ve Yayınlama Adaptörü
1. **Taşınabilir Statik Mod:** Backend gerektirmez. Düzenleme sonrası indirilen `site-config.json` dosyasını sunucudaki `config/site-config.json` üzerine yüklemeniz yeterlidir.
2. **GitHub Repo Sync:** Yalnızca tarayıcı oturumunda (`sessionStorage`) tutulan Fine-grained GitHub Token girildiğinde Dashboard'dan yapılan değişiklikler doğrudan repoya commit edilir. Token hiçbir dosyaya kaydedilmez ve çıkış yapıldığında silinir.
3. **Özel API / Sunucu:** Akademinin kendi HTTPS backend servisi varsa (`PUT`/`POST`), endpoint URL ve header bilgisini girerek doğrudan API üzerinden kayıt yapılabilir.

---

## 4. GitHub Reposu Teslim Önerileri

- **Domain Temizliği:** Kök dizindeki eski `CNAME` dosyası kaldırılmıştır; özel domain tanımını DNS + hosting panelinden yönetin.
- **Branch Düzeni:**
  - `main`: Canlı üretim sürümü.
  - `develop`: Yeni özellik geliştirme dalı.
  - Etiket (`v1.0.0` vb.) push edildiğinde GitHub Actions otomatik olarak `teknosanat-ship-portable.zip` dosyasını üretip Release'e ekler.
- **Müşteri Erişimi:** Repoyu `Private` yapıp TeknoSanat Akademi organizasyonuna transfer edebilir veya kendi hesabınızda tutup akademinin teknik ekibini collaborator olarak ekleyebilirsiniz.
