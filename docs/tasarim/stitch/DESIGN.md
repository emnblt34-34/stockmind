---
name: "StockMind Tasarım Sistemi"
description: "Küçük ve orta ölçekli işletmeler için geliştirilmiş, veri odaklı, ferah ve güven veren Türkçe stok yönetimi ve analiz arayüzü tasarım sistemi."
---

## Overview

StockMind, günlük stok işlemlerini yürüten işletme yöneticileri için tasarlanmış sade, net ve yüksek okunabilirliğe sahip bir SaaS yönetim panelidir. Tasarım dili **Corporate / Modern Minimalism** yaklaşımını benimser: bol beyaz alan, ince kenarlıklar, hizalı rakamlar (`tabular-nums`) ve yalnızca anlam taşıyan durum renkleri. Aşırı gradientlerden, neon renklerden, cam efektlerinden ve görsel kalabalıktan özellikle kaçınılır.

## Colors

Renk paleti ferah bir açık zemin (`#F6F8FA`) üzerinde keskin beyaz kartlar (`#FFFFFF`) ve yüksek kontrastlı koyu arduvaz metin (`#0F172A`) kullanır. Ana vurgu zümrüt yeşili (`#059669`) ve koyu yeşil (`#047857`) güven ve operasyonel netlik sağlarken; uyarı (`#D97706`), kritik stok/hata (`#DC2626`) ve bilgilendirme (`#2563EB`) renkleri yalnızca durum ve veri vurgusu için kullanılır.

- **Birincil Etkileşim (`primary`):** `#047857` — Ana aksiyon butonları ve aktif menü vurguları (beyaz metin ile WCAG AA 4.5:1+ kontrast).
- **Ana Vurgu (`accent`):** `#059669` — Grafik serileri, pozitif stok girişleri ve ikincil vurgular.
- **Yüzeyler (`background`, `surface`):** `#F6F8FA` sayfa zemini, `#FFFFFF` kart ve tablo yüzeyleri, `#E2E8F0` ince kenarlıklar.
- **Durum Renkleri:** `#DC2626` (kritik stok/hata), `#D97706` (uyarı/yaklaşan eşik), `#2563EB` (bilgilendirme/analiz).

```yaml
colors:
  accent: "#059669"
  accent-dark: "#047857"
  success: "#047857"
  on-success: "#FFFFFF"
  success-container: "#E7F4EA"
  on-success-container: "#003825"
  warning: "#B56100"
  on-warning: "#060606"
  warning-amber: "#D97706"
  warning-container: "#FFEDE3"
  on-warning-container: "#6E3900"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-container: "#FFEDEA"
  on-error-container: "#93000B"
  info: "#2563EB"
  on-info: "#FFFFFF"
  info-container: "#EEF0FF"
  on-info-container: "#002A78"
  light:
    background: "#F6F8FA"
    on-background: "#0F172A"
    surface: "#FFFFFF"
    on-surface: "#0F172A"
    surface-subtle: "#F8FAFC"
    on-surface-subtle: "#64748B"
    primary: "#047857"
    on-primary: "#FFFFFF"
    primary-container: "#E7F4EA"
    on-primary-container: "#003825"
    secondary: "#2563EB"
    on-secondary: "#FFFFFF"
    secondary-container: "#EEF0FF"
    on-secondary-container: "#002A78"
    outline: "#E2E8F0"
    outline-strong: "#CBD5E1"
    on-surface-muted: "#64748B"
```

## Typography

Tipografi, veri yoğunluklu tablolarda ve özet kartlarında maksimum okunabilirlik için **Inter** ailesini temel alır. Ürün kodları (SKU) ve teknik tanımlayıcılar için **Source Code Pro** monospace ailesi kullanılır. Tüm sayısal metrikler, tarihler ve stok adetleri `tabular-nums` özelliği ile hizalanır.

```yaml
typography:
  display-md:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  label-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
```

## Layout & Spacing

Masaüstü görünümde (`1440px`) sol tarafta `256px` genişliğinde sabit ve daraltılabilir bir navigasyon menüsü, sağ tarafta ise `#F6F8FA` zemin üzerinde akıcı ana içerik alanı bulunur. Tüm boşluklar **8 px** temel ızgara sistemi (mikro ayarlar için `4px` ara adım) üzerine kuruludur. Tablet (`768px`) ve mobil (`390px`) kırılımlarında sol menü çekmece (drawer) yapısına geçer, çok sütunlu özet kartları tek veya iki sütuna iner ve veri tabloları okunaklı kartlara dönüşür.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
```

## Elevation & Depth

StockMind, derinliği ağır gölgeler yerine **ince kenarlıklar (`1px solid #E2E8F0`)** ve temiz yüzey kontrastı ile kurar. Kartlar ve tablolar `#FFFFFF` yüzey üzerinde `#E2E8F0` kenarlık ve çok hafif doğal bir gölge (`0 1px 2px rgba(15, 23, 42, 0.04)`) taşır. Açılır menüler ve modal pencereler belirgin ama abartısız bir yükselti katmanıyla ayrılır. Cam efekti (`backdrop-blur`) kullanılmaz.

## Shapes

Tüm kartlar, paneller, tablolar ve form elemanları **10–14 px** arası dengeli köşe yuvarlaklığına sahiptir. Dış kapsayıcı kartlar `12px` (`md`), iç butonlar ve girdi alanları `10px` (`DEFAULT`), durum etiketleri ise tam yuvarlak (`full`) veya `8px` (`sm`) köşe kullanır.

```yaml
rounded:
  sm: 8px
  DEFAULT: 10px
  md: 12px
  lg: 14px
  full: 9999px
```

## Motion & Micro-interaction

Geçişler hızlı, net ve işlevseldir. Buton ve menü öğesi durum değişimleri `120ms`, panel veya çekmece açılışları `200ms` içinde tamamlanır. Dekoratif döngüsel animasyonlar kullanılmaz; `prefers-reduced-motion` tercihine saygı duyulur.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Ton:** Profesyonel, net, açıklayıcı ve sakin. Satış veya pazarlama dili kullanılmaz; stok çıkışları "satış geliri", stok değeri "kâr" olarak adlandırılmaz.
- **Dil:** Tüm arayüz metinleri, grafik eksenleri, bildirimler ve hata mesajları %100 Türkçe'dir.
- **Sayı ve Tarih Biçimi:** Türkçe yerel ayarları kullanılır (binlik ayırıcı nokta: `12.840`, ondalık virgül: `3,5`, tarih: `15 Aralık 2026`).
- **Hata ve Durum Mesajları:** Sorunu ve sonraki adımı açıkça belirtir; yalnızca renkle değil ikon ve açıklayıcı metinle sunulur.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
