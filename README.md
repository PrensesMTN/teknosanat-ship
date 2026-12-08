# TeknoSanat Akademi — 3D Uzay Gemisi Sanal Kampüsü

TeknoSanat Akademi'nin uzay gemisi mimarisine sahip dış gövdesini ve iç mekanlarını etkileşimli 3D ortamda gezmeyi sağlayan, **hosting/domain bağımsız (zero lock-in)** sanal kampüs ve yönetim paneli uygulaması.

## Öne Çıkan Özellikler

- **İnteraktif 3D Gemi & Mimari Blueprint Modu:** Three.js PBR dış gövde (`.glb`), blueprint tel kafes görünümü, konsept kaplama katmanı ve karanlık/aydınlık tema desteği.
- **Taşınabilir Runtime Konfigürasyon (`public/config/site-config.json`):** Marka, odalar, 3D modeller ve sunucu ayarları derleme içine gömülmez; çalışma anında yüklenir.
- **Yönetim Paneli (`#/dashboard`):**
  - **Genel & 3D Model:** Akademi adı, başlık, logo, varsayılan tema/görünüm ve dış gemi `.glb` model yolu yönetimi.
  - **Sektörler & Taramalar:** Oda ekleme/silme/düzenleme, 3D koordinat & boyut ayarları ve iç mekan tarama kaynağı (`procedural`, `.glb/.gltf`, `360° Panorama`, `Harici Tur Embed`).
  - **Sunucu & Hosting:** Tek alandan CDN / Asset Base URL değişimi + 3 tak-çıkar yayınlama adaptörü (**Statik JSON**, **GitHub Repo Sync**, **Özel API**).
  - **Domain & Embed:** Akademi web sitesine gömmek için canlı `<iframe>` kodu üretici (`?embed=1`).
  - **Güvenlik & Yedek:** SHA-256 korumalı yönetici girişi, JSON yedekleme/geri yükleme.

## Kurulum ve Geliştirme

```bash
# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat (http://localhost:3000)
npm run dev

# Tip kontrolü
npm run typecheck

# Taşınabilir production build al (çıktı: dist/)
npm run build
```

## Yönetim Paneline Erişim

- Tarayıcıda `#/dashboard` adresine gidin (örn. `http://localhost:3000/#/dashboard`) veya üst menüdeki **YÖNETİM** butonuna tıklayın.
- İlk kurulum şifresi ve tüm sunucu/domain yayınlama adımları için [DEPLOYMENT.md](./DEPLOYMENT.md) dosyasına bakın.

## Ekip ve Katkıda Bulunma

- Ortak geliştirme kuralları, branch/PR akışı ve proje klasör haritası için [CONTRIBUTING.md](./CONTRIBUTING.md) dosyasına bakın.
