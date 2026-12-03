// ==UserScript==
// @name         IglaOTS wiki – kopiuj źródło strony
// @namespace    dawid.iglaots.tools
// @updateURL    https://raw.githubusercontent.com/Rokerio/noweRepo/main/iglaots-kopiuj-zrodlo.user.js
// @downloadURL  https://raw.githubusercontent.com/Rokerio/noweRepo/main/iglaots-kopiuj-zrodlo.user.js
// @version      1.3
// @description  Przyciski do kopiowania tresci strony: tekst, wszystkie zakladki (autoprzeklikiwanie), bloki kodu, HTML
// @match        https://wiki.iglaots.net/*
// @grant        GM_setClipboard
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // --- pobieranie tresci -------------------------------------------------

  // Caly tekst strony, lacznie z ukrytymi zakladkami (Start, Functions, Catalogs...).
  // textContent zwraca tez ukryte elementy, w przeciwienstwie do innerText.
  function pobierzTekst() {
    var kopia = document.body.cloneNode(true);
    kopia.querySelectorAll('script, style, noscript, svg, #ig-kopiuj-box, #ig-kopiuj-panel').forEach(function (e) { e.remove(); });

    // Przed odczytem wstaw znaki nowej linii miedzy blokami, zeby tekst nie zlewal sie w jedna linie.
    kopia.querySelectorAll('br').forEach(function (e) { e.replaceWith('\n'); });
    kopia.querySelectorAll('p, div, li, tr, h1, h2, h3, h4, h5, h6, pre, section, article, header, footer, table')
      .forEach(function (e) { e.appendChild(document.createTextNode('\n')); });
    kopia.querySelectorAll('td, th').forEach(function (e) { e.appendChild(document.createTextNode(' | ')); });

    var tekst = kopia.textContent || '';
    return tekst
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // Tylko kod: bloki <pre> i <code> (przydatne do tabeli funkcji i przykladow Lua).
  // Strona wiki jest rysowana skryptem i nie zawsze uzywa <pre>/<code>, wiec szukamy szerzej:
  // 1) pre, code, textarea, elementy z klasa zawierajaca "code"/"mono"/"lua"/"signature"
  // 2) dowolny element o czcionce monospace (bez zagniezdzonych duplikatow)
  // 3) jesli nic nie znaleziono: caly tekst strony (lepszy niz pusty schowek)
  function pobierzKod() {
    var wynik = [];
    var uzyte = [];

    function dodaj(e) {
      if (e.closest && e.closest('#ig-kopiuj-box, #ig-kopiuj-panel')) return;
      for (var i = 0; i < uzyte.length; i++) {
        if (uzyte[i].contains(e)) return; // juz objete przez rodzica
      }
      var t = (e.value !== undefined && e.tagName === 'TEXTAREA' ? e.value : e.textContent || '').trim();
      if (!t) return;
      // usun wczesniej dodane elementy zagniezdzone w e
      uzyte = uzyte.filter(function (u, idx) {
        if (e.contains(u)) { wynik[idx] = null; return false; }
        return true;
      });
      wynik = wynik.filter(function (x) { return x !== null; });
      uzyte.push(e);
      wynik.push(t);
    }

    document.querySelectorAll('pre, code, textarea, [class*="code" i], [class*="mono" i], [class*="lua" i], [class*="signature" i]')
      .forEach(dodaj);

    // Zawsze sprawdz tez elementy z czcionka monospace (kod w ukrytych zakladkach bywa bez pre/code).
    document.querySelectorAll('body *').forEach(function (e) {
      if (e.closest('pre, code, textarea')) return;
      var f = '';
      try { f = getComputedStyle(e).fontFamily || ''; } catch (x) { return; }
      if (/mono|courier|consolas|menlo/i.test(f) && e.children.length < 40) dodaj(e);
    });

    if (!wynik.length) {
      var tekst = pobierzTekst();
      pokazStatus('Brak blokow kodu, kopiuje caly tekst', true);
      return tekst;
    }
    return wynik.join('\n\n----\n\n');
  }

  // Zrodlo HTML wyrenderowanej strony (po wykonaniu JS), bez naszego panelu.
  function pobierzHtml() {
    var kopia = document.documentElement.cloneNode(true);
    var panel = kopia.querySelector('#ig-kopiuj-box');
    if (panel) panel.remove();
    return '<!DOCTYPE html>\n' + kopia.outerHTML;
  }


  // --- przeklikiwanie zakladek -------------------------------------------
  // Wiki laduje tresc zakladek (Start, Functions, Catalogs...) dopiero po kliknieciu, wiec
  // klikamy kazda po kolei, czekamy na przerysowanie i zbieramy WIDOCZNY tekst.
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function znajdzZakladki() {
    var sel = 'a[href*="#tab-"], [data-tab], [data-bs-target^="#tab"], [data-target^="#tab"], [role="tab"], ' +
              'button[id*="tab" i], [class*="tabs" i] a, [class*="tabs" i] button, [class*="tab-nav" i] *';
    var lista = [];
    document.querySelectorAll(sel).forEach(function (e) {
      if (e.closest('#ig-kopiuj-box')) return;
      var nazwa = (e.textContent || '').trim().replace(/\s+/g, ' ');
      if (!nazwa || nazwa.length > 40) return;
      if (e.children.length > 3) return;
      if (lista.some(function (x) { return x.el === e || x.el.contains(e) || e.contains(x.el); })) return;
      if (lista.some(function (x) { return x.nazwa === nazwa; })) return;
      lista.push({ el: e, nazwa: nazwa });
    });
    return lista;
  }

  function widocznyTekst() {
    var box = document.getElementById('ig-kopiuj-box');
    var stary = box ? box.style.display : '';
    if (box) box.style.display = 'none';
    var root = document.querySelector('main, article, [class*="content" i], #content') || document.body;
    var t = (root.innerText || '').trim();
    if (box) box.style.display = stary;
    return t;
  }

  function zbierzZakladki() {
    var zakladki = znajdzZakladki();
    if (!zakladki.length) {
      pokazStatus('Nie znalazlem zakladek, kopiuje widoczny tekst', true);
      return Promise.resolve(widocznyTekst());
    }
    var aktywna = zakladki.find(function (z) {
      return z.el.classList.contains('active') || z.el.getAttribute('aria-selected') === 'true' ||
             (z.el.parentElement && z.el.parentElement.classList.contains('active'));
    });
    var zebrane = [];
    var chain = Promise.resolve();
    zakladki.forEach(function (z) {
      chain = chain.then(function () {
        try { z.el.click(); } catch (e) { /* pomijamy */ }
        return sleep(450).then(function () {
          zebrane.push({ nazwa: z.nazwa, linie: widocznyTekst().split('\n').map(function (s) { return s.trimEnd(); }) });
        });
      });
    });
    return chain.then(function () {
      if (aktywna) { try { aktywna.el.click(); } catch (e) { /* nic */ } }
      // Linie wspolne dla WSZYSTKICH zakladek (menu boczne itp.) pokazujemy tylko raz.
      var wspolne = zebrane[0].linie.filter(function (l) {
        return l.trim() && zebrane.every(function (z) { return z.linie.indexOf(l) !== -1; });
      });
      var out = zebrane.map(function (z) {
        var unikalne = z.linie.filter(function (l) { return wspolne.indexOf(l) === -1; }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
        return '===== ZAKLADKA: ' + z.nazwa + ' =====\n' + unikalne;
      });
      out.push('===== WSPOLNE (menu itp.) =====\n' + wspolne.join('\n'));
      return out.join('\n\n');
    });
  }

  // --- kopiowanie --------------------------------------------------------

  function kopiuj(tekst) {
    try {
      if (typeof GM_setClipboard === 'function') {
        GM_setClipboard(tekst, 'text');
        return Promise.resolve(true);
      }
    } catch (e) { /* przechodzimy do alternatyw */ }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(tekst).then(function () { return true; }, function () { return zapasowe(tekst); });
    }
    return Promise.resolve(zapasowe(tekst));
  }

  function zapasowe(tekst) {
    try {
      var ta = document.createElement('textarea');
      ta.value = tekst;
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }


  // --- okno z wynikiem (niezawodne na telefonie) -------------------------
  // GM_setClipboard bywa cichym falszywym "sukcesem" na mobilnych przegladarkach, a po
  // przeklikiwaniu zakladek nie ma juz gestu uzytkownika. Dlatego wynik zawsze pokazujemy
  // w polu tekstowym i kopiujemy dopiero DRUGIM tapnieciem (swiezy gest) albo recznie.
  function pokazPanel(dane, nazwa) {
    var stary = document.getElementById('ig-kopiuj-panel');
    if (stary) stary.remove();

    var p = document.createElement('div');
    p.id = 'ig-kopiuj-panel';
    p.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.85);display:flex;flex-direction:column;padding:12px;gap:8px;font-family:system-ui,sans-serif;';

    var naglowek = document.createElement('div');
    naglowek.style.cssText = 'color:#fff;font-size:14px;';
    naglowek.textContent = nazwa + ': ' + dane.length + ' znakow. Dotknij "Kopiuj do schowka", potem wklej w czacie.';
    p.appendChild(naglowek);

    var ta = document.createElement('textarea');
    ta.value = dane;
    ta.readOnly = true;
    ta.style.cssText = 'flex:1;width:100%;box-sizing:border-box;font-size:12px;font-family:monospace;background:#fff;color:#000;border-radius:8px;padding:8px;';
    p.appendChild(ta);

    var wiersz = document.createElement('div');
    wiersz.style.cssText = 'display:flex;gap:8px;';

    function mk(txt, kolor, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = txt;
      b.style.cssText = 'flex:1;background:' + kolor + ';color:#fff;border:0;border-radius:24px;padding:14px;font-size:16px;font-weight:600;';
      b.addEventListener('click', fn);
      wiersz.appendChild(b);
      return b;
    }

    var kb = mk('Kopiuj do schowka', '#14803c', function () {
      var ok = false;
      try {
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        ok = document.execCommand('copy');
      } catch (e) { ok = false; }
      var koniec = function (ok2) {
        kb.textContent = ok2 ? 'Skopiowano - wklej w czacie' : 'Nie wyszlo: zaznacz tekst recznie';
        kb.style.background = ok2 ? '#14803c' : '#b42318';
      };
      if (ok) { koniec(true); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(dane).then(function () { koniec(true); }, function () { koniec(false); });
      } else { koniec(false); }
    });
    mk('Zamknij', '#475569', function () { p.remove(); });

    p.appendChild(wiersz);
    document.body.appendChild(p);
    ta.focus();
    ta.select();
  }

  // --- interfejs (duze przyciski pod kciuk) ------------------------------

  var box = document.createElement('div');
  box.id = 'ig-kopiuj-box';
  box.style.cssText = [
    'position:fixed', 'right:10px', 'bottom:70px', 'z-index:2147483647',
    'display:flex', 'flex-direction:column', 'gap:8px', 'align-items:flex-end',
    'font-family:system-ui,sans-serif'
  ].join(';');

  var status = document.createElement('div');
  status.style.cssText = 'background:#111;color:#fff;padding:6px 10px;border-radius:8px;font-size:13px;display:none;max-width:70vw;';
  box.appendChild(status);

  function pokazStatus(msg, ok) {
    status.textContent = msg;
    status.style.background = ok ? '#14803c' : '#b42318';
    status.style.display = 'block';
    setTimeout(function () { status.style.display = 'none'; }, 3500);
  }

  function przycisk(etykieta, kolor, pobierz, nazwa) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = etykieta;
    b.style.cssText = [
      'background:' + kolor, 'color:#fff', 'border:0', 'border-radius:28px',
      'padding:14px 18px', 'font-size:15px', 'font-weight:600',
      'box-shadow:0 2px 8px rgba(0,0,0,.4)', 'min-width:130px', 'touch-action:manipulation'
    ].join(';');
    b.addEventListener('click', function () {
      pokazStatus('Pracuje...', true);
      Promise.resolve(pobierz()).then(function (dane) {
        if (!dane) { pokazStatus('Brak danych: ' + nazwa, false); return; }
        kopiuj(dane);            // proba automatyczna (moze sie nie udac, wiec nie ufamy jej)
        pokazPanel(dane, nazwa); // pewna droga: okno z tekstem i przyciskiem kopiowania
      }).catch(function (e) { pokazStatus('Blad: ' + e.message, false); });
    });
    box.appendChild(b);
  }

  przycisk('Kopiuj tekst', '#2563eb', pobierzTekst, 'tekst strony');
  przycisk('Kopiuj zakładki', '#0f766e', zbierzZakladki, 'wszystkie zakladki');
  przycisk('Kopiuj kod', '#7c3aed', pobierzKod, 'bloki kodu');
  przycisk('Kopiuj HTML', '#475569', pobierzHtml, 'HTML');

  document.body.appendChild(box);

  // Strona jest SPA i moze przerysowac body: jesli panel zniknie, dodaj go z powrotem.
  new MutationObserver(function () {
    if (!document.body.contains(box)) document.body.appendChild(box);
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
