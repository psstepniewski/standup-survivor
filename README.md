# Standup Survivor

Przetrwaj dzień pracy od 9:00 do 17:00. Pingi ze Slacka, zaproszenia na spotkania i koledzy z „masz chwilkę?” nadciągają ze wszystkich stron, a o 16:00 wchodzi Planowanie kwartalne.

**[Zagraj w przeglądarce →](https://psstepniewski.github.io/standup-survivor/)**

![Popołudnie w open space](docs/screenshot.jpg)

## Jak grać

- **Ruch:** `WASD` albo strzałki. Na telefonie przeciągnij palcem po ekranie.
- **Atak:** automatyczny. Ty tylko unikasz i zbierasz story pointy.
- **Awans:** po zapełnieniu paska story pointów wybierasz 1 z 3 ulepszeń (myszką albo `1` / `2` / `3`).
- **Pauza:** `Esc` albo `P`.

Jedna godzina w grze trwa minutę, więc cały dzień to około 8 minut. Wygrywasz, jeśli dotrwasz do 17:00 albo pokonasz bossa wcześniej. Przegrywasz, gdy Focus spadnie do zera.

### Wrogowie

| | Kto | Co robi |
|---|---|---|
| 💬 | Ping na Slacku | Mały, szybki, przychodzi chmarami |
| 🙋 | „Masz chwilkę?” | Kolega, który goni cię szybciej niż inni |
| 📅 | Spotkanie | Wolne, ale wytrzymałe |
| 🎫 | Ticket | Po zamknięciu rozpada się na trzy subtaski |
| 🔥 | Incydent na produkcji | Elitarny przeciwnik od 14:00 |
| 📊 | Planowanie kwartalne | Boss o 16:00, rzuca agendą i woła na „krótki sync” |

### Ulepszenia

Bronie: **Odrzuć** (pieczątka w najbliższego wroga), **Słuchawki z ANC** (strefa ciszy wokół ciebie), **Do Not Disturb** (blokuje trafienie), **Odpiszę asynchronicznie** (mail odbijający się między wrogami).

Pasywne: mechaniczna klawiatura, skróty klawiszowe, planning poker, kawa z ekspresu, drugi monitor, długi weekend.

## Uruchomienie

```bash
npm install
npm run dev      # http://localhost:5173/standup-survivor/
npm run build    # statyczny build w dist/
```

## Jak to powstało

Projekt na Vibe Kwartał w SoftwareMill: kod w całości napisał agent AI (Claude Code), a postacie wygenerowało AI w Figmie. Stack to TypeScript, Vite i czysty Canvas 2D, bez silnika gry.
