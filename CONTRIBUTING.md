# Katkıda Bulunma ve Geliştirici Rehberi

**TeknoSanat Akademi 3D Sanal Kampüs** (`PrensesMTN/teknosanat-ship`) projesine hoş geldiniz. Bu rehber, ekipteki geliştiricilerin çakışma yaşamadan ve canlı yayını bozmadan ortak çalışabilmesi için hazırlanmıştır.

---

## 1. Hızlı Başlangıç

```bash
# Repoyu klonla
git clone https://github.com/PrensesMTN/teknosanat-ship.git
cd teknosanat-ship

# Bağımlılıkları yükle
npm install

# Yerel geliştirme sunucusunu başlat (http://localhost:3000)
npm run dev
```

- Yerel yönetim paneli (`http://localhost:3000/#/dashboard`) ilk açılışta `localhost` üzerinde ilk kurulum şifresi belirlemenize izin verir.

---

## 2. Branch ve Pull Request (PR) Akışı

> **Önemli:** `main` dalına yapılan her push, `.github/workflows/pages.yml` üzerinden **canlı GitHub Pages sitesini** otomatik günceller. Bu nedenle doğrudan `main` dalına yarım kod göndermeyin.

1. Yeni bir işe başlamadan önce `main` dalını güncelleyin ve yeni bir dal açın:
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feat/yeni-ozellik   # veya fix/hata-duzeltmesi
   ```
2. Değişikliklerinizi küçük, anlaşılır commit'ler halinde kaydedin.
3. Dalınızı GitHub'a gönderin ve `main` dalına hedefleyen bir **Pull Request (PR)** açın:
   ```bash
   git push -u origin feat/yeni-ozellik
   ```
4. PR onaylandıktan sonra `main` ile birleştirin.

---

## 3. PR Öncesi Zorunlu Kontroller

Kod göndermeden önce aşağıdaki kontrollerin hatasız geçtiğinden emin olun:

```bash
# TypeScript tip kontrolü (0 hata olmalı)
npm run typecheck

# Taşınabilir production build testi (dist/ klasörü git'e eklenmez)
npm run build
```

- Arayüz değişikliklerini hem **masaüstü** (`1280×800`) hem de **mobil** (`390×844`) görünümde kontrol edin.
- Tarayıcı konsolunda hata veya başarısız ağ isteği kalmadığından emin olun.

---

## 4. Proje Klasör Haritası

| Yol | Sorumluluk |
| --- | --- |
| `src/core/Engine.ts` | Three.js sahne, kamera, walkthrough ve dokunmatik kontroller |
| `src/scene/ShipHull.ts` & `public/models/spaceship_hull.glb` | Dış uzay gemisi 3D modeli |
| `src/scene/WalkthroughDeck.ts` | İç mekan 11 oda yerleşimi, duvarlar, kapılar ve yürüyüş sınırları |
| `src/scene/InteriorManager.ts` & `public/scans/` | `.glb` / `360°` panorama / embed tarama yükleyici |
| `src/components/` | Ana 3D arayüz, mobil menüler, walkthrough ve tarama overlay'leri |
| `src/dashboard/` | Yönetim paneli (`#/dashboard`) ve sekmeleri |
| `public/config/site-config.json` | Odalar, marka bilgileri ve tarama yolları |

---

## 5. Güvenlik Kuralları (Kritik)

- `.env`, `.env.local`, düz metin şifreler, GitHub Personal Access Token (PAT) veya özel API anahtarlarını **asla commit etmeyin**.
- Yönetici şifresi için `npm run hash-password` komutuyla tuzlanmış `v2:...` özeti üretin ve yalnızca hosting panelinde `VITE_ADMIN_PASSWORD_HASH` ortam değişkeni olarak tanımlayın (detaylar: [DEPLOYMENT.md](./DEPLOYMENT.md)).
- `src/utils/crypto.ts`, `src/services/assetResolver.ts` ve `src/dashboard/DashboardAuth.tsx` içindeki güvenlik kontrollerini devre dışı bırakmayın.
