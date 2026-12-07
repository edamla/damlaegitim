# Damla Okul — Tasarım Sistemi

> **Dokümantasyon:** [README.md](README.md) (kurulum), [AGENTS.md](AGENTS.md) (kurallar ve mimari), [design.md](design.md) *(bu dosya)*

Arayüz [shadcn/ui](https://ui.shadcn.com) tasarım dilini izler: nötr yüzeyler, ince kenarlık, az gölge, tek vurgu rengi, adı görevini söyleyen token'lar. shadcn/ui React ve Tailwind ister; burada aynı dil **saf CSS ve vanilla JS** ile yazılmıştır. Node, paket veya derleme adımı yoktur.

## İlkeler

1. **İçerik önce.** Mobilde ilk ekranda kitap görünür; filtre elin altında kalır.
2. **Tek vurgu rengi.** Yeşil (`--primary`) asıl eylem ve seçili durum içindir. Bir alanda tek dolu yeşil düğme olur.
3. **Yerel HTML.** Panel için `<dialog>`, akordeon için `<details>`, carousel için scroll-snap.
4. **JS olmadan da okunur.** Kitap listesi ve bağlantılar HTML'dedir; JS yalnız süzer ve kısaltır.
5. **Uzay katmanı.** Sayfa başlığı, kısa yollar, kutu başlıkları ve hizmet tanıtımı beyazdan nane yeşiline geçen yüzeyde durur. Uzay hissini renk değil efekt verir: gezen yeşil ışık, süzülen parçacık, yörünge, kenarda dönen ışık. Siyah ya da koyu zemin kullanmayın.
6. **Hareketin görevi var.** Kutu açılışı (`@starting-style`), sayfa geçişi (View Transitions), listeye uçan kapak. Yalnız CSS/tarayıcı özellikleri; destek yoksa sayfa animasyonsuz çalışır, `prefers-reduced-motion` hepsini durdurur.
7. **Açık tema.** Koyu tema yoktur; tek tük `prefers-color-scheme` bloğu eklemeyin.

## Dosyalar

| Dosya | İçerik |
|-------|--------|
| `assets/css/ui.css` | Font, token, temel, yerleşim ve tüm ortak bileşenler (dosya başındaki sıraya uyun) |
| `assets/js/ui.js` | Dialog/sheet, carousel, header gölgesi, footer akordeonu, yukarı çık |
| `assets/css/fontawesome-all.min.css` | İkonlar (Font Awesome 5.15.4, yerel) |

### Sayfaya özel CSS

| Dosya | Sayfa |
|-------|-------|
| `ogretmen-wizard.css` | `/ogretmen`, `/kitapla-buyuyen-siniflar` |
| `curriculum-browse.css` | `/anatemalar`, `/degerler`, `/egilimler`, `/beceriler` |
| `oku360.css` | `/oku360` |
| Sayfa içi `<style>` | `linkler`, `akillitahta`, `hakkimizda`, `olcme-degerlendirme`, `kitapla-buyuten-siniflar`, `teklif`, `instagram-carousel.html` |

## Token'lar

`ui.css` → `:root`. Bileşenlerde sabit renk yerine bunları kullanın.

| Token | Değer | Görev |
|-------|-------|-------|
| `--background` / `--foreground` | `#fafafa` / `#212529` | Sayfa zemini / metin |
| `--card`, `--popover` | `#ffffff` | Kart ve panel yüzeyi |
| `--primary` / `--primary-hover` | `#03a87c` / `#028a66` | Asıl eylem, seçili durum / hover ve metin bağlantısı |
| `--accent` / `--accent-foreground` | `#e8f7f2` / `#026b50` | Açık yeşil zemin: rozet, etkin satır |
| `--secondary`, `--muted` | `#f1f3f5` | İkincil düğme, sakin zemin |
| `--muted-foreground` | `#5f6871` | Yardımcı metin |
| `--destructive` | `#ea2f65` | Silme, uyarı |
| `--border` / `--input` | `#dee2e6` / `#ced4da` | Kenarlık / form kenarlığı |
| `--ring` | yeşil, %35 | Odak halkası |
| `--warm` / `--warm-muted` | `#9a6500` / `#fdf6e8` | Kitap etiketleri |
| `--footer` | `#25272a` | Footer zemini |
| `--space`, `--space-2`, `--space-glow`, `--space-muted` | `#ffffff`, `#d9f4ea`, `#025a43`, `#3b4a44` | Uzay yüzeyi, ışık, üzerindeki yardımcı metin |
| `--radius-sm` / `--radius` / `--radius-lg` | 6 / 10 / 14 px | Küçük öğe / düğme ve alan / kart ve panel |
| `--shadow-xs` … `--shadow-lg` | | Düğme → panel |
| `--header-h`, `--tabbar-h`, `--nav-height` | | Header, mobil alt çubuk, üstte sabit kalan yükseklik (mobilde 0) |

Sınıf ikon renkleri: okul öncesi `--primary`; 1 ve 5 `#e67e22`; 2 ve 6 `#e84393`; 3 ve 7 `#27ae60`; 4 ve 8 `#8e44ad`.

`--color-*`, `--font-display`, `--font-nav` sayfaya özel dosyalar için tutulan takma adlardır; yeni kodda kullanmayın.

**Yazı:** KoHo 400 / 500 / 700 ve italik (yerel WOFF2). Başlık boyutları `clamp()` ile akar. Form alanları 16 px'tir; küçülürse iOS sayfayı yakınlaştırır.

## Kırılma noktaları

| Genişlik | Değişen |
|----------|---------|
| < 576 px | Dialog alttan açılır (bottom sheet) |
| < 768 px | Arama tam ekran, footer akordeon, kartlar 2 sütun |
| ≥ 768 px | Kitap detayı 2 sütun, kartlar 3 sütun, önizleme bağlantıları panelde açılır |
| ≥ 992 px | Kartlar 4 sütun |
| ≥ 1200 px | Yapışkan header ve açık menü; alt çubuk kalkar; katalog 5 sütun |

## Bileşenler

| shadcn/ui | Sınıf | Not |
|-----------|-------|-----|
| Button | `.btn` + `.btn-primary` `.btn-secondary` `.btn-outline` `.btn-ghost` · `.btn-sm` `.btn-lg` `.btn-icon` | Dokunmatikte en az 40–44 px |
| Card | `.card`, `.book-card`, `.bundle-card`, `.bundle-item`, `.contact-card` | Kapak `object-fit: contain`, başlık en çok 3 satır |
| Badge | `.badge`, `.badge-outline`, `.book-curriculum__chip` | |
| Input / Select | `.input`, `.form-control`, `.form-select` | |
| Sınıf kutuları | `.grade-picker`, `.grade-box[aria-pressed]` | Sınıf seçimi (`grade-picker.html`); simge ve sayı yok |
| Tabs | `.tabs-list` > `.tabs-trigger[aria-pressed]` | Tür filtresi |
| Breadcrumb | `.breadcrumb` > `.breadcrumb-item` | |
| Accordion | `.faq-list__item`, `.site-footer__col` | `<details>` |
| Dialog | `.dialog`, `.dialog--media` | `popup.html`; `openPopup({ title, bodyHtml, variant })` |
| Sheet | `.sheet` | Mobil menü |
| Command | `.command` | Arama paneli |
| Carousel | `[data-carousel]` > `.carousel__track` | `data-carousel-prev/next/dots/autoplay`; fareyle sürüklenir, `autoplay` olanda oklar başa döner |
| Skeleton | `.skeleton` | |

Dialog açmak için JS yazmak gerekmez:

```html
<button type="button" class="btn btn-outline" data-dialog-open="ornek">Aç</button>
<dialog class="dialog" id="ornek" aria-labelledby="ornek-baslik">
  <div class="dialog__header">
    <h2 class="dialog__title" id="ornek-baslik">Başlık</h2>
    <button type="button" class="btn btn-ghost btn-icon" data-dialog-close aria-label="Kapat"><i class="fas fa-times" aria-hidden="true"></i></button>
  </div>
  <div class="dialog__body">…</div>
</dialog>
```

### Siteye özgü parçalar

- **Filtre çubuğu** (`.filter-bar`): kaydırınca üstte kalır ve tek satıra iner (`.is-compact`); sınıf kutuları mobilde 5'li iki satır, yana kaydırma yok. Boş sonuçta `.filter-empty`.
- **Alt çubuk** (`.tabbar`): < 1200 px. Wizard sayfalarında `body.no-tabbar` ile kapalıdır, çünkü Geri / İleri düğmeleri alttadır.
- **Kısa yollar** (`.shortcuts`): anasayfada slider altında dört öğretmen işi.
- **Listeme ekle** (`.list-toggle`, `[data-list-toggle]`): kartın sağ üstünde; seçili durum `aria-pressed`. Sayı `.list-count`, bildirim `.toast`.
- **Sınıfta kullanın** (`.teacher-guide`): satın alana sunulan HDS ve analizli raporun tanıtımı.
- **Kapaklar:** kart görsel alanı 7:8, masaüstünde 4, mobilde 2 sütun; kapak kırpılmaz. Boşluklu 400×452 şablonu `ui.js` `is-padded-cover` ile işaretler, kartta %10 büyür. Yeni kapakları en az 800 px genişlikte, çevresinde boşluk bırakmadan hazırlayın.
- **3B sahne** (`.stage3d`, `.page-header__planet`): yalnız marka yeşili, nane ve beyaz; sayfada en fazla bir sahne.
- **Öneriler** (`.offers`): `.offer-series` satır listesi, `.offer-bundle` paket kartı, `.related-books` kaydırmalı satır; her öneri gerekçesini gösterir.
- **En küçük boyutlar:** yazı 13 px (alt çubuk etiketi 12 px), form alanı 16 px (iOS yakınlaştırmasın), mobil dokunma alanı 40 px.
- **Kitap detayı** (`.book-page`): mobil sıra kapak → başlık ve düğmeler → tanıtım, müfredat ve "Sınıfta kullanın" → künye.
- **Öğretmen formu:** mobilde kitap eklemek sayfayı kaydırmaz; sayı "İleri (3 ürün)" düğmesinde görünür.

## Görseller

- Kapak: `assets/images/ean/{ean}.jpg|webp`, yalnız `eanimage.html` ile. Listede `loading="lazy"` verin.
- Kapaklarda `<source>` kullanmayın; WebKit lazy kapakların hepsini indirir.
- Slider: mobil 1181×950, masaüstü 1250×504; mobil hedef ≤ 120 KB.

## Erişilebilirlik

- Seçili durum `aria-pressed` / `aria-current` ile verilir; stil de buna bağlanır.
- İkon düğmesine `aria-label`, süs ikonuna `aria-hidden="true"`.
- Odak halkasını kaldırmayın. `prefers-reduced-motion` açıksa animasyon ve otomatik geçiş durur.

## Yeni stil eklerken

1. Önce tablodaki bileşenlere bakın; çoğu ihtiyaç karşılanır.
2. Yeni bileşeni `ui.css` içinde ilgili bölüme BEM adıyla ekleyin (`.blok__parca--varyant`), değerleri token'dan alın.
3. Yalnız tek sayfada geçen stil sayfa içi `<style>` olabilir.
4. `row`, `col-md-*`, `mb-3`, `d-flex` gibi yardımcılar `ui.css`'teki küçük kümedir, Bootstrap değildir; orada olmayan sınıf etkisizdir.
5. 390 px ve 1366 px'te bakın: yatay taşma yok, dokunma hedefi ~40 px.

Eklemeyin: Bootstrap, Tailwind, jQuery, CDN font/ikon, Node araç zinciri.
