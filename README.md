# Travel Map

**[Wypróbuj demo](https://travel-map-krata.netlify.app)**. Działa bez serwera, a zaznaczenia zostają w Twojej przeglądarce.

Prywatna mapa odwiedzonych krajów i regionów na własnym serwerze. Działa w przeglądarce, na telefonie i komputerze.

![Mapa Europy z zaznaczonymi regionami](docs/mapa.webp)

Mapa świata, czcionki i flagi są w obrazie i działają bez internetu.

Po przybliżeniu przeglądarka dociąga miasta, drogi i ulice z OpenStreetMap przez [OpenFreeMap](https://openfreemap.org) (za darmo, bez klucza).
Ten serwis widzi wtedy adres IP i oglądany obszar, ale nie Twoje zaznaczenia. W ustawieniach wyłączysz szczegóły albo
przesuniesz moment, w którym się pojawiają.

## Jak to wygląda

| Regiony kraju, ciemny motyw | Wysyłanie mapy |
| --- | --- |
| ![Panel Czech z listą regionów](docs/region.webp) | ![Panel wysyłania mapy z podglądem pliku](docs/wyslij.webp) |

| Mapa na telefonie | Region | Statystyki |
| --- | --- | --- |
| ![Mapa na telefonie](docs/telefon-mapa.webp) | ![Panel Włoch na telefonie](docs/telefon-kraj.webp) | ![Statystyki na telefonie](docs/telefon-statystyki.webp) |

Zaznaczenia na zdjęciach są przykładowe.

## Uruchomienie

Każda zmiana na `main` buduje na GitHubie gotowy obraz `ghcr.io/kratagit/travel-map:latest`. Na serwerze wystarczy plik `docker-compose.yml`:

```sh
docker compose pull && docker compose up -d
```

To samo polecenie aktualizuje aplikację. Obraz jest prywatny, więc serwer musi być raz zalogowany: `docker login ghcr.io -u kratagit`,
a jako hasło token GitHub (classic) z uprawnieniem `read:packages`. Bez obrazu zbudujesz ją z kodu: `docker compose up -d --build`.

Otwórz `http://adres-serwera:8420`. Inny port wpiszesz w `docker-compose.yml`, w linijce `8420:3000` po lewej stronie dwukropka.

**Aplikacja nie ma logowania.** Każdy, kto zna adres, widzi mapę i może ją zmieniać. W sieci domowej lub przez VPN
to zwykle wystarcza. Jeśli wystawiasz ją do internetu, dodaj hasło w reverse proxy (np. `basic_auth` w Caddy).

## Co jest w środku

- **Mapa** w dwóch poziomach: kraje i regiony. Płaska lub jako globus.
- **Nazwy** takie, jakich używa się na miejscu, a pod nimi polskie w nawiasie. Szukać można po obu.
- **Szybkie zaznaczanie**: dotknięcie mapy od razu zmienia status. Każdą zmianę można cofnąć.
- **Menu na mapie**: prawy przycisk myszy (na telefonie przytrzymanie palca) zaznacza, odznacza albo dodaje do planów.
- **Statystyki** z samych zaznaczeń: kraje, regiony, obszar i odległości.
- **Dom**: wskazujesz go raz w ustawieniach, a statystyki pokazują, dokąd i w którą stronę jest od niego najdalej. Punkt zapisuje się w bazie
  i w kopii zapasowej, ale nie trafia do wysyłanych map.
- **Wysyłanie mapy**: PDF (A4, ostry przy każdym powiększeniu) albo jedno zdjęcie. Pokazuje same odwiedzone obszary jako kolaż wycinków
  albo cały świat. Plik powstaje w przeglądarce. Przyciski „Wyślij” i „Kopiuj” wymagają HTTPS (lub localhost), pobieranie działa zawsze.

## Kopia zapasowa

W ustawieniach pobierzesz i wczytasz kopię danych (plik JSON). Całą bazę trzyma wolumen `travel-map-data`:

```sh
docker compose stop
docker run --rm -v travel-map-data:/data -v "$PWD":/kopia alpine tar czf /kopia/travel-map.tgz -C /data .
docker compose start
```

## Rozwój

Wymaga Node 24.

```sh
npm install && npm run dev:api          # API na porcie 3000
cd web && npm install && npm run dev    # interfejs z podglądem na żywo
npm test                                # testy API
```

`tools/data` buduje pliki mapy ze źródeł (`npm install && npm run build`). Potrzebne tylko do odświeżenia danych.
Identyfikatory regionów są zapisane w bazie, więc przy zmianie zasad łączenia nie zmieniaj istniejących.

## Źródła danych

Granice i miasta: [Natural Earth](https://www.naturalearthdata.com) (domena publiczna). Oryginalne nazwy: [Wikidane](https://www.wikidata.org) (CC0). Szczegóły w zbliżeniu: © [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL), [OpenMapTiles](https://www.openmaptiles.org/), OpenFreeMap.
Flagi: [flag-icons](https://github.com/lipis/flag-icons) (MIT). Czcionka: Barlow (OFL).
Podział na regiony jest własny. Granice sporne są uproszczone i nie wyrażają stanowiska politycznego.
