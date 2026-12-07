# Damla Okul

> **Dokümantasyon:** Bu projenin belgeleri üç dosyada toplanmıştır; ilgili değişiklikte o dosyayı güncelleyin:
>
> - [README.md](README.md) — Genel bakış, kurulum ve hızlı başlangıç *(bu dosya)*
> - [AGENTS.md](AGENTS.md) — Teknik mimari ve geliştirme kuralları (`CLAUDE.md` buraya yönlendirir)
> - [design.md](design.md) — Stil, tasarım sistemi ve UI bileşenleri
>
> Wizard / TYMM runtime verisi: [edamla/data](https://github.com/edamla/data) → `damla_site.zip` → `sh scripts/import_site_data.sh`

[damlaokul.com](https://damlaokul.com) — Damla Yayınevi’nin okul yayınları ve eğitim materyallerini tanıtan statik web sitesi.

Yeni Maarif Modeline uygun eğitim setleri, hikaye kitapları ve kataloglar tek bir katalogda sunulur.

## Özellikler

- **Ürün kataloğu** — Sınıf ve tür (Eğitim / Hikaye) bazlı filtreleme, paylaşılabilir hash URL’leri
- **Kitap detay sayfaları** — Kapak, metadata, TYMM alanları (`degerler`, `anatema`, `beceriler`) ve Öykümatik `kazanim` kodları, `preview_link` ile önizleme (İncele), `examlink` ile HDS PDF, `damlaurl` doluysa Satın Al / boşsa Bilgi (tedarik popup)
- **Ürün inceleme linkleri** — `/urun-inceleme-linkleri` sayfasında tüm `preview_link` dolu kitaplar; arama, kopyala ve WhatsApp paylaşımı
- **Kataloglar** — Html / PDF katalog görüntüleme
- **Anasayfa slider** — Kampanya ve duyuru görselleri
- **Instagram carousel** — `@okul.damla` hesabının güncel gönderileri (Behold JSON feed)
- **Arama** — Lunr.js ile Türkçe harfe duyarsız kitap araması (`Ctrl+K`); site genelinde `?q=` deep link ve paylaşılabilir arama URL'si
- **shadcn/ui tasarım dili** — Token tabanlı, saf CSS + vanilla JS bileşenler; Node veya derleme adımı yok
- **Mobil öncelikli gezinme** — Altta sabit çubuk (Anasayfa, Ürünler, Ara, Öğretmen, Menü), yapışkan filtre, akordeon footer
- **Statik & hızlı** — Jekyll ile önceden derlenmiş HTML, GitHub Pages üzerinde yayın
- **Performans odaklı** — Lazy arama, yerel fontlar, lazy WebP kapaklar, koşullu script yükleme
- **Temaya göre kitaplar** — `/temalar`: 33 tema ve değer için kitap listesi; içerik `_data/temalar.yml`
- **Listeme ekle** — Kitap kartlarından öğretmen talep listesine ekleme; `/ogretmen` formu dolu açılır
- **Öğretmen talep formu** — [`/ogretmen`](/ogretmen) 6 adımlı wizard; kitap listesi + Google Sheets + e-posta ([AGENTS.md](AGENTS.md#öğretmen-talep-formu-wizard))
- **SEO & AI keşfi** — `robots.txt`, modüler `llms.txt` hub, site geneli `?q=` arama URL'leri, otomatik kitap meta, Book/FAQ JSON-LD, `/sss` sayfası



## Teknoloji


| Katman        | Teknoloji                                                              |
| ------------- | ---------------------------------------------------------------------- |
| Site motoru   | Jekyll 3.10 (`github-pages` gem, Ruby)                                 |
| Arayüz        | shadcn/ui tasarım dili, saf CSS: `assets/css/ui.css` ([design.md](design.md)) |
| JavaScript    | Vanilla JS (`ui.js`, `book-filter.js`) + Lunr.js (lazy)                |
| Fontlar       | Yerel: KoHo (WOFF2), Font Awesome 5.15.4                               |
| Yayın         | GitHub Pages                                                           |
| İçerik        | Markdown + YAML front matter                                           |


Node.js veya npm **gerekmez**.

## Hızlı Başlangıç



### Sistem gereksinimleri

Yerel geliştirme için aşağıdaki ortam önerilir. Canlı site GitHub Pages üzerinde derlenir; prod için bu araçların sunucuda kurulu olması gerekmez.

#### Tüm platformlar


| Gereksinim             | Zorunlu | Açıklama                                                                 |
| ---------------------- | ------- | ------------------------------------------------------------------------ |
| **Git**                | Evet    | Repoyu klonlamak ve sürüm kontrolü                                       |
| **Ruby 3.2+**           | Evet    | Jekyll ve gem bağımlılıkları (`github-pages` gem — canlı ile aynı sürüm) |
| **Bundler**            | Evet    | `Gemfile` üzerinden gem kurulumu (`install.sh` eksikse kurar)            |
| **Python 3** + **pip** | Evet    | Font WOFF2 subset (`fonttools`, `brotli` — `install.sh` kurar)           |
| **Bash**               | Evet    | `install.sh` / `start.sh` ve `scripts/*.sh` için                         |


Node.js veya npm **gerekmez**.

#### Windows (önerilen: Windows 10 ve üzeri)


| Gereksinim                    | Zorunlu   | Açıklama                                                                                                                        |
| ----------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **Windows 10+**               | Evet      | Geliştirme ortamı hedefi                                                                                                        |
| **Git for Windows**           | Evet      | [git-scm.com](https://git-scm.com/) — **Git Bash** ile `sh install.sh` / `sh start.sh`                                          |
| **RubyInstaller**             | Evet      | [rubyinstaller.org](https://rubyinstaller.org/) — Ruby 3.2 veya üstü + **Devkit** (MSYS2) seçin; kurulumdan sonra Git Bash'i yeniden açın |
| **winget**                    | Önerilen  | Windows App Installer ile gelir; `install.sh` ImageMagick ve libwebp kurulumunda kullanır                                       |
| **ImageMagick** / **libwebp** | Opsiyonel | Yoksa `install.sh` winget ile kurmayı dener; başarısızsa site jpg/png ile çalışır                                               |


Windows'ta `winget` yoksa (eski Windows veya kurumsal kısıt): ImageMagick'i [imagemagick.org](https://imagemagick.org) üzerinden manuel kurun veya yalnızca jpg/png ile devam edin.

```powershell
# winget kurulu mu kontrol
winget --version

# Manuel kurulum (install.sh başarısızsa)
winget install ImageMagick.ImageMagick
winget install Google.Libwebp
```



#### macOS


| Gereksinim   | Zorunlu  | Açıklama                                                       |
| ------------ | -------- | -------------------------------------------------------------- |
| **Homebrew** | Önerilen | `install_image_tools.sh` → `brew install imagemagick` / `webp` |
| **Ruby 3.2+** | Evet     | `brew install ruby` veya RubyInstaller benzeri                 |




#### Linux


| Gereksinim                          | Zorunlu  | Açıklama                                                                       |
| ----------------------------------- | -------- | ------------------------------------------------------------------------------ |
| **imagemagick**, **webp** paketleri | Önerilen | `install_image_tools.sh` → `sudo apt install imagemagick webp` (Debian/Ubuntu) |




#### Özet: ne ne için?


| Araç                | Kullanım                                                          |
| ------------------- | ----------------------------------------------------------------- |
| Ruby + Bundler      | Jekyll build / serve                                              |
| Python + fonttools  | `subset_font.sh` — OTF/TTF → WOFF2                                |
| winget (Windows)    | `install_image_tools.sh` — ImageMagick + libwebp otomatik kurulum |
| ImageMagick / cwebp | `generate_webp.sh` — jpg/png → WebP (`start.sh` hook)             |
| Git Bash            | Windows'ta shell script'leri çalıştırma                           |




### Kurulum (ilk kez)

```bash
git clone https://github.com/<org>/damlaegitim.git
cd damlaegitim
sh install.sh
```

`install.sh` — sıfırdan kurulum (hook yok):

1. Ruby / Bundler kontrolü
2. `bundle install`
3. Python `fonttools` + `brotli`
4. WOFF2 font dönüşümü (`subset_font.sh` — mevcut woff2 güncel ise atlanır)
5. Font boyut kontrolü (`check_fonts.sh`)
6. Görsel araçları (`install_image_tools.sh` — Windows: winget ImageMagick + libwebp)
7. `_data/webp_manifest.yml` yoksa oluşturma
8. İsteğe bağlı `damla_site.zip` import (`DAMLA_DATA_IMPORT=auto`)
9. `jekyll build` ile kurulum doğrulama



### Yerel geliştirme (kurulum sonrası)

```bash
sh start.sh
```

`start.sh` — geliştirme hook'ları + sunucu:

1. Büyük görselleri raporlar (`check_images.sh`)
2. Eksik WebP üretir (`generate_webp.sh`)
3. Koşullu site veri import (`import_site_data.sh` — `damla_site.zip`)
4. `bundle exec jekyll serve`

| Ortam değişkeni | Varsayılan | Açıklama |
| ---------------- | ---------- | -------- |
| `DAMLA_SITE_ZIP` | `../data/data/zip/damla_site.zip` | Prebuilt paket yolu |
| `DAMLA_DATA_IMPORT` | `auto` | `auto` \| `always` \| `never` |

Tarayıcıda [http://localhost:4000](http://localhost:4000) adresini açın.

Windows’ta Git Bash ile `sh install.sh` ve `sh start.sh` çalıştırılabilir. Alternatif:

```bash
bundle exec jekyll serve
```



### Canlıya alma

**GitHub Pages**, `main` dalındaki kaynağı **kendi Jekyll süreciyle** derler (`Gemfile` → `github-pages` gem). Actions veya `gh-pages` statik dalı kullanılmaz. Kökte **`.nojekyll` olmamalı** (aksi halde GitHub Jekyll çalıştırmaz).

**Pages ayarı (bir kez):** Settings → Pages → **Deploy from a branch** → **`main`** → **`/ (root)`**.

Veri güncellemesi (edamla/data) GitHub’da otomatik import **yok**; push öncesi yerelde:

```bash
sh scripts/build_for_github_pages.sh
```

Bu script: `import_site_data.sh` → `bundle exec jekyll build` (yerel doğrulama). Ardından import edilen dosyaları commit edin:

```bash
git add _data/tymm.json _data/turkiye_adres_il_ilce.json assets/data/
git add -A
git commit -m "feat: içerik ve site verisi"
git push origin main
```

GitHub push sonrası Pages Jekyll build tetiklenir. Sadece içerik değiştiyse ve veri dosyaları zaten repoda güncelse doğrudan `git push` yeterli.

`bundle exec github-pages health-check` isteğe bağlıdır (Linux/WSL önerilir).

## Kurulum ve geliştirme script'leri


| Script                                                                           | Ne zaman                      | Görev                                                                                                                                              |
| -------------------------------------------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[install.sh](install.sh)`                                                       | İlk kez (`git clone` sonrası) | Ruby gems, fonttools, WOFF2 subset, görsel araçları (winget), `jekyll build` doğrulama — **hook yok**                                              |
| `[start.sh](start.sh)`                                                           | Her geliştirme oturumu        | `check_images` + `generate_webp` + koşullu `import_site_data` + `jekyll serve`                                                                                        |
| `[scripts/import_site_data.sh](scripts/import_site_data.sh)`                     | `start.sh` / manuel           | `damla_site.zip` → `_data/` + `assets/data/`                                                                                              |
| `[scripts/build_for_github_pages.sh](scripts/build_for_github_pages.sh)`       | Push öncesi                   | Import + yerel `jekyll build` (GitHub ile aynı gem); sonra veri dosyalarını commit + `git push`                                                                         |
| `[scripts/install_image_tools.sh](scripts/install_image_tools.sh)`               | `install.sh` içinden          | Windows: winget ImageMagick + libwebp; macOS: brew; Linux: apt                                                                                     |
| `[scripts/generate_webp.sh](scripts/generate_webp.sh)`                           | `start.sh` içinden            | `ean/` ve `slides/` için eksik `.webp` üretir; `_data/webp_manifest.yml` günceller                                                                 |
| `[scripts/refresh_image_paths.sh](scripts/refresh_image_paths.sh)`               | Dahili                        | Windows'ta winget kurulum yollarını PATH'e ekler                                                                                                   |
| `[scripts/check_images.sh](scripts/check_images.sh)`                             | `start.sh` içinden            | Büyük görselleri raporlar (dosyaya dokunmaz)                                                                                                       |
| `[scripts/subset_font.sh](scripts/subset_font.sh)`                               | `install.sh` içinden          | OTF/TTF → WOFF2 subset                                                                                                                             |
| `[scripts/check_fonts.sh](scripts/check_fonts.sh)`                               | `install.sh` içinden          | Font boyut uyarı raporu                                                                                                                            |
| `[scripts/normalize_book_frontmatter.rb](scripts/normalize_book_frontmatter.rb)` | Manuel                        | Kitap front matter sıralama; `preview_link`, `examlink`, `damlaurl` korunur; eski `review_link`/`previewpage`/`damlayayinevi` taşınır veya silinir |
| `[scripts/map_story_metadata.rb](scripts/map_story_metadata.rb)`                 | Manuel                        | `genre: story` kitaplarda TYMM metadata eşlemesi (`_data/tymm.json` import gerekir) |
| `[scripts/ogretmen-submit.gs](scripts/ogretmen-submit.gs)`                     | Workspace     | Öğretmen wizard backend; e-tablo Apps Script’ine yapıştırılır — [AGENTS.md](AGENTS.md#öğretmen-talep-formu-wizard) |


Windows Git Bash'te sıfırdan kurulum: `sh install.sh` → geliştirme: `sh start.sh`.

## Proje Yapısı (özet)

```
_books/          Ürünler (kitap / eğitim seti)
_catalogs/       Kataloglar
_data/           Jekyll data (webp_manifest, dersler, anatemalar; tymm/adres import ile)
assets/data/     Wizard okul listesi (il bazında JSON) (damla_site.zip import; Pages için repoda commit)
_pages/          Statik sayfalar + search-index.json
_layouts/        HTML şablonları
_includes/       Ortak bileşenler (menü, kart, filtre, arama, öğretmen araçları)
assets/css/      Stiller (ui.css + fontawesome + sayfaya özel dosyalar)
assets/fonts/    Yerel fontlar (Koho, fontawesome)
assets/js/       Script'ler
assets/images/   Görseller, slider ve kapaklar (jpg/png; .webp otomatik üretilebilir)
scripts/         Kurulum ve geliştirme araç script'leri (yukarıdaki tablo)
install.sh       İlk kurulum
start.sh         Geliştirme sunucusu + hook'lar
index.html       Anasayfa
```

Detaylı mimari için [AGENTS.md](AGENTS.md), stil için [design.md](design.md). Veri pipeline: [edamla/data](https://github.com/edamla/data).

## SEO ve AI Crawler


| Dosya / URL                        | Açıklama                                                                      |
| ---------------------------------- | ----------------------------------------------------------------------------- |
| `robots.txt`                       | Arama motorları ve AI botlara tam erişim; sitemap + llms hub referansı        |
| `/llms.txt`                        | LLM indeks (hub): özet, bölüm linkleri, iletişim                              |
| `/llms/*.txt`                      | Modüler bölümler: ana sayfalar, eğitim/hikaye kitapları (tümü), kataloglar    |
| `/?q=`                             | Site geneli arama deep link; SearchAction kanonik giriş                       |
| `/sss`                             | Sıkça sorulan sorular (görünür içerik + FAQPage JSON-LD)                      |
| `assets/js/search.js`              | Spotlight arama; `?q=` okuma + `syncUrlQuery` (`history.replaceState`)        |
| `_includes/book-seo-tags.html`     | Kitap sayfaları meta / Open Graph / Twitter                                   |
| `_includes/structured-data-*.html` | schema.org JSON-LD (Organization, WebSite, Product, Book, FAQ)                |
| `_includes/related-books.html`     | Kitap detayda ilgili ürünler (grades + genre)                    |


`book-minimal-content.html` ince kitap sayfalarının görünür metnidir. Sitede gizli metin kullanılmaz. `llms.txt` yapay zekâ araçları için site haritasıdır.

Kitap `description:` opsiyoneldir; boşsa başlık, sınıf ve türden otomatik üretilir. `previewbook` layout: `book-minimal-content` + tam ekran iframe (gizli `d-none` ölü kod kaldırılmış).

**Doğrulama:** `bundle exec jekyll build` sonrası `_site/robots.txt`, `_site/llms.txt`, `_site/llms/egitim-kitaplari.txt`, `/?q=damla` arama modalı, örnek kitap meta + JSON-LD. Ayrıntılar: [AGENTS.md — SEO](AGENTS.md#seo-ve-ai-crawler-altyapısı).

## Yeni Ürün Ekleme

1. `_books/` altında yeni bir `.md` dosyası oluşturun
2. Front matter alanlarını doldurun:

```yaml
---
layout: book
title: "Ürün Adı"
categories: ["Hikaye", "Ortaokul"]

# Standart Book Attributes
ean: 9786053832874
preview_link: "https://cdn.e-damla.com.tr/PUBLIC/ornek-sayfalar/9786053832874/index.html"
examlink: ""
damlaurl: ""
oncelik: 9  # 0: En Öncelikli 9: En az öncelikli

# Spesific Filterable Attributes
# degerler: TYMM Erdem-Değer çerçevesi (max 6) | anatema: TYMM Eğilimler | kazanim: Öykümatik kod (H.k.b.n) | beceriler: TYMM Beceriler | unite: TYMM üniteleri (story UI/filtre dışı)
genre: story
grades: [3, 4]
tags: [empati, dedektiflik]
degerler: [Saygı, Dürüstlük, Sorumluluk, Adalet]
anatema: [Saygı, Empati, Merak]
kazanim: [H.1.2.1, H.3.3.3]
beceriler: [Okuma Becerisi, "Problem Çözme Becerisi"]
unite: ["Oyun Dünyası", "Değerlerimizle Varız"]
---
Ürün açıklaması buraya...
```

Eğitim setlerinde (`genre: education`) `akillitahta` bloğu ekleyin; en az bir URL doluysa **Akıllı Tahta İndir** butonu görünür:

```yaml
genre: education
akillitahta:
  exe: ""
  deb: ""
  appimage: ""
  dmg: ""
```

`oncelik` ürün listesinin **birincil** sırasıdır: `0` en üstte, `9` en sonda. Aynı `oncelik` değerindeki kitaplar kendi içinde sınıfa göre küçükten büyüğe, sonra başlığa göre alfabetik dizilir. Alfabetik sıralama birincil değildir. `/urunler`, anasayfa ve kademe katalogları bu sırayı kullanır. Alan yoksa `9` kabul edilir.

Hikaye kitaplarında `degerler`, `anatema`, `beceriler`, `kazanim` ve `tags` [`book-hero-meta.html`](_includes/book-hero-meta.html) ile başlık altında gösterilir (`unite` story kitaplarda UI'da gösterilmez). Eğitim setlerinde Maarif uyum tablosu gövdede markdown tablo olarak yer alır.

`tags` serbest etiket (`empati`, `Dedektiflik`). `kazanim` yalnızca Öykümatik kod dizisi (`H.1.2.1`); sitede kod olarak gösterilir. `preview_link` doluysa İncele butonu görünür. `examlink` doluysa ve `_config.yml` içinde `examlink: true` ise HDS butonu görünür. `damlaurl` doluysa **Satın Al**, boşsa **Bilgi** (tedarik popup). `genre: education` kitaplarda `akillitahta` (`exe`, `deb`, `appimage`, `dmg`) en az bir URL doluysa **Akıllı Tahta İndir** popup’u açılır; popup’ta Windows / Pardus / macOS etiketleri gösterilir.

1. Kapak görselini `assets/images/ean/{ean}.jpg` olarak ekleyin (jpg/png optimize edin; `.webp` `sh start.sh` ile otomatik üretilir)
2. `sh scripts/check_images.sh` ile boyut kontrolü yapın (veya `sh start.sh` — hook olarak çalışır)
3. `sh start.sh` ile önizleyin
4. Commit ve push



## Kategoriler

Kitaplar iki ana kategoriye ayrılır: Eğitim ve Hikaye. Her biri kademeye göre Okul Öncesi (0), İlkokul (1–4) veya Ortaokul (5–8) alır. 

# Kitap kategorileri: Eğitim / Hikaye + kademe

İki eksen; `genre` türü, `grades` kademeyi verir:

- Ana kategori: `Eğitim` (`genre: education`) veya `Hikaye` (`genre: story`)
- Kademe (her iki tür için aynı): `0` → Okul Öncesi; `1–4` → İlkokul; `5–8` → Ortaokul

Front matter örneği (altı geçerli kombinasyon):

- `categories: ["Eğitim", "Okul Öncesi"]`
- `categories: ["Eğitim", "İlkokul"]`
- `categories: ["Eğitim", "Ortaokul"]`
- `categories: ["Hikaye", "Okul Öncesi"]`
- `categories: ["Hikaye", "İlkokul"]`
- `categories: ["Hikaye", "Ortaokul"]`

```mermaid
flowchart TD
  book[Kitap]
  book --> edu[Eğitim]
  book --> story[Hikaye]
  edu --> eduOO[Okul Öncesi 0]
  edu --> eduIlk[İlkokul 1-4]
  edu --> eduOrta[Ortaokul 5-8]
  story --> storyOO[Okul Öncesi 0]
  story --> storyIlk[İlkokul 1-4]
  story --> storyOrta[Ortaokul 5-8]
```



`/kategoriler.html` beş düz grup listeler: Eğitim, Hikaye, İlkokul, Ortaokul, Okul Öncesi. Kitap hem türde hem kademede görünür. Hiyerarşik menü bu turun dışında.

## Stil Düzenleme

Renk token’ları, tipografi, bileşen kataloğu ve tasarım kuralları için [design.md](design.md) dosyasına bakın.

Özet: renk ve ölçüler `assets/css/ui.css` başındaki `:root` token’larındadır; marka rengini değiştirmek için `--primary` ve `--primary-hover` yeter. Yeni bileşen de aynı dosyaya eklenir.

## Performans ve Görsel Optimizasyonu

Site hızı için uygulanan önlemler:


| Alan            | Uygulama                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------ |
| Hero slider     | CSS scroll-snap; mobil/masaüstü ayrı WebP, ilk görsel preload                              |
| Kitap kapakları | WebP `<img>`, `loading="lazy"`; liste 20’şer kitapla açılır                                |
| Arama           | Lunr lazy-load; indeks `/assets/search-index.json`                                         |
| Scriptler       | Bootstrap ve slider kütüphanesi yok; `ui.js` ~5 KB, hepsi `defer`                          |
| CSS             | Ortak stil tek dosya (`ui.css`, ~43 KB)                                                    |
| Fontlar         | Font Awesome yerel; KoHo WOFF2 subset (~14 KB / ağırlık)                                 |
| Instagram       | Feed `IntersectionObserver` ile gecikmeli yüklenir                                         |




### Görsel politikası


| İş                       | Araç                                                     |
| ------------------------ | -------------------------------------------------------- |
| Resize / JPEG sıkıştırma | **Photoshop** (manuel) — ImageMagick ile resize yapılmaz |
| jpg/png → webp           | `scripts/generate_webp.sh` (`start.sh` hook)             |
| Boyut uyarısı            | `scripts/check_images.sh` — dosyaya dokunmaz             |


Mobil slider `*m.jpg` hedefi: ≤ 120 KB (`sh scripts/check_images.sh slides`). Kod tarafında webp preload ve `<picture>` ile LCP iyileşir; kalıcı küçültme Photoshop ile yapılır.

### Cloudflare mobil benchmark (referans)

Mobil skor ~55; LCP ~11.5 s (büyük mobil jpeg preload + yanlış LCP kaynağı). Kod optimizasyonları: mobil webp preload, mobil-öncelik slider, defer JS, content-visibility. Retest: Cloudflare Speed Test mobil.

### Görsel kontrol scripti

Görseller manuel optimize edilir. Script yalnızca büyük dosyaları raporlar:

```bash
sh scripts/check_images.sh          # Tüm klasörler
sh scripts/check_images.sh slides   # Slider görselleri
sh scripts/check_images.sh ean      # Kitap kapakları
```



### WebP otomatik üretim (hibrit)

`assets/images/ean/` ve `assets/images/slides/` altındaki jpg/png dosyalarından eksik `.webp` varyantları üretilir; manifest `[_data/webp_manifest.yml](_data/webp_manifest.yml)` güncellenir. `[eanimage.html](_includes/eanimage.html)`, `[book-card.html](_includes/book-card.html)` ve `[slider.html](_includes/slider.html)` yalnızca manifest'te kayıtlı webp'ler için `<source type="image/webp">` ekler — araç veya dosya yoksa jpg/png ile devam eder, 404 oluşmaz.


| Aşama                    | Ne yapar                                                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `install.sh`             | `install_image_tools.sh` — Windows'ta winget ile ImageMagick (`ImageMagick.ImageMagick`) ve gerekirse libwebp (`Google.Libwebp`) kurar |
| `start.sh`               | `generate_webp.sh` — eksik webp üretir, manifest günceller                                                                             |
| `refresh_image_paths.sh` | Winget kurulum yollarını Git Bash PATH'ine ekler                                                                                       |


```bash
sh scripts/generate_webp.sh         # Manuel çalıştırma
sh start.sh                         # Geliştirme: check_images + generate_webp + jekyll serve
```

Araçlar: `cwebp` (libwebp) veya ImageMagick (`magick`). Kurulumda otomatik denenir; yoksa site jpg ile çalışır. Üretilen `.webp` dosyalarını commit etmek prod GitHub Pages için önerilir.

### Font WOFF2 üretimi

```bash
pip install fonttools brotli   # bir kez
sh scripts/subset_font.sh      # Tüm fontlar için WOFF2 oluşturur (fontawesome hariç)
```



### Cloudflare

Site şu an Cloudflare DNS-only modunda (gri bulut).

## Instagram Carousel

Anasayfada `@okul.damla` gönderilerini gösteren carousel modülü `[_includes/instagram-carousel.html](_includes/instagram-carousel.html)` dosyasındadır. Tek dosyada inline HTML, CSS ve JS içerir.

### Kurulum

1. [behold.so](https://behold.so) üzerinde `okul.damla` hesabını bağlayın
2. Çıktı tipi **JSON** olan bir feed oluşturun
3. `_config.yml` içindeki `instagram_carousel.feed_url` alanına feed URL’sini yazın:

```yaml
instagram_carousel:
  username: okul.damla
  profile_url: https://instagram.com/okul.damla
  feed_url: 'https://feeds.behold.so/XXXX'
  limit: 12
```

Başka bir sayfaya eklemek için:

```liquid
{% include instagram-carousel.html %}
```



## Arama

Header’daki arama kutusu, mobil alt çubuktaki **Ara** veya `Ctrl+K` / `⌘K` ile açılır. `↑ ↓` ile gezilir, `Enter` seçili kitabı açar, `Esc` kapatır.

- Türkçe harfler önemsizdir: "zamanın kapıları", "ZAMANIN KAPILARI" ve "zamanin kapilari" aynı sonucu verir
- 4+ haneli sayılar barkod (`ean`) olarak aranır
- `?q=terim` ile her sayfada arama açık gelir (paylaşılabilir bağlantı)
- İndeks build sırasında `/assets/search-index.json` olarak üretilir; Lunr yalnız arama açılınca yüklenir
- Dosyalar: [`assets/js/search.js`](assets/js/search.js), [`_includes/search-lunr.html`](_includes/search-lunr.html), [`_data/arama.yml`](_data/arama.yml), [`_pages/search-index.json`](_pages/search-index.json)

## Menü ve Gezinme

Menüye bağlantı eklemek için yalnız [`_includes/menu-header.html`](_includes/menu-header.html) başındaki listeyi düzenleyin (`adres|etiket|ikon`); masaüstü menü ve mobil panel birlikte güncellenir. Header, mobil panel ve alt çubuk [`_includes/site-header.html`](_includes/site-header.html) içindedir.

## Kitap Detay Popup’ları

Tanıtım (YouTube), Satın Al / Bilgi, İncele, HDS ve Akıllı Tahta İndir butonları `[_includes/popup.html](_includes/popup.html)` ile açılır (`[_includes/book-detail-actions.html](_includes/book-detail-actions.html)`). `damlaurl` doluysa **Satın Al** ürün sayfasını iframe’de açar; boşsa **Bilgi** tedarik popup’unu gösterir. HDS yalnızca `_config.yml` içinde `examlink: true` ve kitap `examlink` doluysa görünür. İncele yalnızca `preview_link` dolu kitaplarda görünür. **Akıllı Tahta İndir** yalnızca `genre: education` ve `akillitahta` altında en az bir dolu URL (`exe`, `deb`, `appimage`, `dmg`) varsa görünür.

## Footer

Bağlantı grupları (Okulöncesi, İlkokul, Ortaokul, Öğretmen, Kurumsal) ve iletişim alanı [`_includes/footer-menu.html`](_includes/footer-menu.html) içindedir. Mobilde gruplar kapalı akordeon, geniş ekranda sütundur. Yeni bağlantı bu dosyaya elle eklenir.

### İletişim bilgileri

Telefon, e-posta ve adres `_config.yml` kök seviyesinde tanımlanır:

```yaml
contact_phone: "+90 212 514 28 28"
contact_phone_href: "tel:+902125142828"
contact_email: "iletisim@damlayayinevi.com.tr"
contact_address: "Alemdar Mh. Prof. Kazım İsmail Gürkan Cad. No:8 Fatih, 34110 İstanbul"
```

Paylaşılan partial: `[_includes/contact-info.html](_includes/contact-info.html)`

```liquid
{% include contact-info.html mode='footer' %}  {# footer #}
{% include contact-info.html mode='page' %}   {# iletişim sayfası #}
```

## Sayfalar


| URL                       | Açıklama                                                                 |
| ------------------------- | ------------------------------------------------------------------------ |
| `/`                       | Anasayfa — slider + sınıf/tür filtreli ürün listesi + Instagram carousel |
| `/urunler`                | Tüm ürünler, sınıf/tür nav filtresi, hash URL desteği                    |
| `/urunler/:title`         | Ürün detay                                                               |
| `/kataloglar`             | Katalog listesi                                                          |
| `/kataloglar/:title`      | Katalog detay                                                            |
| `/urun-inceleme-linkleri` | Ürün inceleme linkleri — `preview_link` dolu kitaplar, arama + paylaşım  |
| `/temalar`                | Tema ve değere göre hikâye kitapları                                     |
| `/ogretmen`               | Öğretmen talep formu — sınıf, okuma/eğitim listesi, iletişim, Sheets gönderimi |
| `/hakkimizda`             | Hakkımızda                                                               |
| `/iletisim`               | İletişim                                                                 |




## Filtre URL’leri

Anasayfa ve `/urunler` sayfasında sınıf/tür filtresi URL hash ile paylaşılabilir (Jekyll rebuild gerekmez):

```
/urunler#okul-oncesi          → Okul öncesi (tüm türler)
/urunler#okul-oncesi/egitim   → Okul öncesi, eğitim
/urunler#1-sinif/hikaye       → 1. sınıf, hikaye
/#2-sinif/egitim              → Anasayfa, 2. sınıf eğitim
```

Nav’dan filtre seçildiğinde URL otomatik güncellenir; hash ile açılan sayfada filtre sayfa yüklenirken uygulanır.

## Lisans ve İletişim

© Damla Yayınevi — [damlaokul.com](https://damlaokul.com)

- [Facebook](https://www.facebook.com/damlayayinevi)
- [Instagram (Damla Yayınevi)](https://instagram.com/damlayayinevi)
- [Instagram (Damla Okul)](https://instagram.com/okul.damla)
- [YouTube](https://www.youtube.com/c/damlayayinevi)
- [Twitter](https://twitter.com/damlayayinevi)

