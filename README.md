# Plemiona – skrypty użytkownika

Skrypty do Tampermonkey / Violentmonkey. Kliknij link **Instaluj** – przeglądarka otworzy okno instalacji. Skrypty aktualizują się same po podbiciu `@version`.

| Skrypt | Wersja | Instalacja |
|---|---|---|
| Plemiona – Cofanie wojsk wg wiosek (gracz → wioska → wycofaj) | 1.1 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/cofanie-wg-wiosek.user.js) |
| Dostawy MK - drzewo do celu (bicie monet) | 2.5.1 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/dostawy-mk-drzewo.user.js) |
| Duże strzałki przełączania wiosek | 1.2 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/duze-strzalki-wiosek.user.js) |
| Dysponent Grup – wysyłka | 1.13.0 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/dysponent-grup-wysylka.user.js) |
| Plemiona - Giełda Premium: alarm + wypełniacz | 5.56 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/gielda-premium.user.js) |
| Plemiona – Grupy flag (Zagroda / Surowce / Atak / Rekrutacja) | 1.0.1 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/grupy-flag.user.js) |
| Plemiona – Klin PRO (normalny + z cofki, auto) | 3.26 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/klin-pro.user.js) |
| Plemiona – Obstawy + Stałki (masowe wsparcie) | 2.6 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/obstawy-stalki.user.js) |
| Plemiona – statystyki gracza w dymku mapy | 2.10 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/plemiona-mapa-statystyki.user.js) |
| Plemiona - nazwy Taxi / Bolt | 5.5 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/plemiona-nazwy.user.js) |
| Plemiona – Plemienny Poker podpowiedź | 1.6 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/plemiona-poker-podpowiedz.user.js) |
| Plemiona – Plemienny Poker podpowiedź | 1.5 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/plemiona-poker-podpowiedz.user.js) |
| Plemiona – Relikty i flagi: planer rozmieszczenia (rekrutacja / atak / obrona) | 1.15.0 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/relikty-planer.user.js) |
| Plemiona – Skaner defa offem (Dzienne + raporty) | 2.4 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/skaner-defa-offem.user.js) |
| Plemiona – Strażnik planu ataku | 1.29 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/straznik-planu-ataku.user.js) |
| Plemiona – Zrzut źródła strony (do wklejenia Claude) | 1.1 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/plemiona-zrzut-zrodla.user.js) |
| Masowy Zbierak API (Plemiona) | 7.6 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/zbierak-api.user.js) |
| Plemiona – Sprawdzacz skryptów (README vs to urządzenie) | 1.0.0 | [Instaluj](https://raw.githubusercontent.com/Rokerio/noweRepo/main/sprawdzacz-skryptow.user.js) |

## Sprawdzanie na urządzeniu

Zainstaluj **Sprawdzacz skryptów** – przycisk 🔎 w rogu gry porównuje tę listę z tym, co jest zainstalowane na danym urządzeniu (✅ aktualny, 🔄 do aktualizacji, ❌ nie widziany). Każdy skrypt zapisuje swoją wersję w `localStorage` (`gdp_registry`) przy uruchomieniu, więc „nie widziany” = niezainstalowany albo jeszcze nie uruchomiony na swojej stronie. Nowy skrypt do README musi mieć tę samą linijkę rejestru pod `==/UserScript==`.

## Aktualizacja

Po zmianie skryptu podbij `@version` w nagłówku i wrzuć na `main`. Tampermonkey sprawdza aktualizacje wg własnego harmonogramu (Ustawienia → Sprawdzaj aktualizacje), a ręcznie: Narzędzia → Sprawdź aktualizacje.

## Plany (BBCode do wklejenia w Strażniku)

- [Plan na 20.11.2026 – wejście 17:00 (OFF) i 17:01 (szlachcice), 39 ataków](https://raw.githubusercontent.com/Rokerio/noweRepo/main/plan-2026-11-20.txt)

## Inne skrypty (nie Plemiona)

Link bez `raw.githubusercontent.com`, żeby Sprawdzacz skryptów (który liczy skrypty z Plemion) ich nie zaliczał jako „nie widziany”.

- **IglaOTS wiki – kopiuj źródło strony** (v1.3): przyciski na `wiki.iglaots.net` kopiujące tekst, wszystkie zakładki (sam je przeklikuje), bloki kodu albo HTML strony; wynik pokazuje w oknie z przyciskiem kopiowania. Wygodne na telefonie. [Instaluj](https://github.com/Rokerio/noweRepo/raw/main/iglaots-kopiuj-zrodlo.user.js)
- **IglaOTS Helper – Hunt HUD (knight + mag)** (`igla-hunt-hud.lua`): skrypt Lua do Helpera. HUD z HP/many, exp/h, czasem huntu, stamina/soul, alarmy niskiego HP/many i paraliżu, przypomnienie o zmianie ringu, opcjonalny awaryjny stop huntu (Ctrl+Shift+Q). Zapisz jako `assistant_scripts/igla-hunt-hud.lua` (folder z przycisku Open Folder w Helperze). [Plik](https://github.com/Rokerio/noweRepo/blob/main/igla-hunt-hud.lua)
