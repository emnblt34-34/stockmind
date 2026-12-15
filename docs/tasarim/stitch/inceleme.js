// Yalnız sentetik tasarım gezintisi. Kimlik doğrulama, stok yazma veya CSV üretmez.
const mobileDesign = location.pathname.includes('-mobil');
const note = document.createElement('div');
note.className = 'design-note';
note.textContent = 'Demo verisi · Tasarım örneği; kayıt yapılmaz.';
const overview = document.createElement('a');
overview.href = '../index.html';
overview.textContent = 'Ekranlar ve akış';
note.append(overview);
document.body.prepend(note);
const routes = {'Kontrol Paneli':'panel', 'Ürünler':'urunler', 'Stok Hareketleri':'hareketler', 'Analizler':'analiz', 'Raporlar':'analiz', 'Kategoriler':'urun-formu'};
for (const a of document.querySelectorAll('a[href="#"]')) {
  const label = a.textContent.trim();
  const route = Object.keys(routes).find(text => label.endsWith(text));
  if (route) a.href = routes[route] + (mobileDesign && routes[route] !== 'urun-formu' ? '-mobil' : '') + '.html';
}
document.querySelectorAll('form').forEach(form => form.addEventListener('submit', event => event.preventDefault()));
const search = document.querySelector('input[type="search"]');
if (search && !search.labels.length) search.setAttribute('aria-label', 'Ürün adı veya SKU ile ara');
if (search && document.querySelector('tbody')) {
  search.addEventListener('input', () => {
    const query = search.value.toLocaleLowerCase('tr-TR');
    document.querySelectorAll('tbody tr').forEach(row => row.hidden = !row.textContent.toLocaleLowerCase('tr-TR').includes(query));
  });
}
for (const button of document.querySelectorAll('button')) {
  const isMouseOut = button.getAttribute('aria-label') === 'Kablosuz Mouse stok çıkışı yap';
  const isMouseCardOut = button.textContent.trim() === 'Çıkış' && button.closest('article')?.textContent.includes('Kablosuz Mouse');
  if (isMouseOut || isMouseCardOut) button.addEventListener('click', () => location.href = mobileDesign ? 'hareketler-mobil.html' : 'hareketler.html');
}
if (location.pathname.includes('analiz')) {
  const period = document.createElement('p');
  period.className = 'design-period';
  period.textContent = '15.11.2026–14.12.2026 · Son 30 tamamlanmış gün · Türkiye saati (Europe/Istanbul)';
  document.querySelector('main').prepend(period);
}
const txType = document.getElementById('tx-type');
if (txType) {
  const reason = document.querySelector('#adj-reason-wrap input');
  const adjust = () => reason.required = txType.value.startsWith('adj_');
  txType.addEventListener('change', adjust);
  adjust();
  const originalState = window.setFlowState;
  window.setFlowState = state => {
    originalState(state);
    const preview = document.querySelector('aside[aria-label="İşlem önizlemesi"]');
    preview.querySelector('h2').textContent = state === 'success' ? 'İşlem sonucu' : 'İşlem önizlemesi';
    preview.querySelector('dt').textContent = state === 'success' ? 'Önceki stok' : 'Son okunan stok';
    preview.querySelectorAll('dt')[2].textContent = state === 'success' ? 'İşlem sonrası stok' : 'Tahmini kalan stok';
    preview.querySelector('div.bg-light-surface-subtle').hidden = ['unknown','insufficient'].includes(state);
    const submit = document.getElementById('tx-submit-btn');
    if (state === 'unknown') {
      document.getElementById('prev-after').textContent = 'Doğrulanamadı';
      submit.disabled = true;
      document.getElementById('tx-submit-label').textContent = 'Sonuç doğrulanmalı';
    }
    if (state === 'success') {
      submit.disabled = true;
      document.getElementById('tx-submit-label').textContent = 'İşlem tamamlandı';
    }
  };
}
const mobileReason = document.getElementById('mobile-reason');
if (mobileReason) {
  const type = document.querySelectorAll('form select')[1];
  type.addEventListener('change', () => mobileReason.required = type.value.startsWith('Düzeltme'));
}
function mobileState(state) {
  const result = document.getElementById('mobile-result');
  const submit = document.querySelector('button[type="submit"]');
  result.hidden = false;
  submit.disabled = state === 'loading';
  result.textContent = {
    success:'Örnek sonuç: 7 adet çıkış kaydedildi. Yeni stok: 13 adet.',
    insufficient:'Ayrı örnek: mevcut 5 adet, istenen 8 adet. Yetersiz stok; çıkış kaydedilmedi.',
    loading:'Kaydediliyor… Sonuç bekleniyor.'
  }[state];
}
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  for (const menu of document.querySelectorAll('#mobile-menu, #tablet-drawer')) {
    if (!menu.hidden) { menu.hidden = true; document.querySelector('button[aria-label="Menüyü aç"]')?.focus(); }
  }
});
