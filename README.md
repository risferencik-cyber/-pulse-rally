# PULSE RALLY – mobilní nasazení přes GitHub + Cloudflare

Tato složka obsahuje již sestavenou hru (Klasická / Mistrovská, sólo trénink, denní výzva, výbava i turnaj pro 3–8 hráčů) a Worker se dvěma Durable Objects (místnosti a turnaje). Na GitHubu z ní vytvoř nebo aktualizuj repozitář a Cloudflare Workers Builds ho nasadí bez počítače.

## Co musí být v repozitáři (celkem 12 souborů)

Všechno do kořene repozitáře, se stejnou strukturou jako v této složce:

```
index.html                  celá hra (JS, CSS i fonty v jednom souboru)
worker.js                   server: realtime místnosti + turnaje (Durable Objects)
package.json
wrangler.jsonc
manifest.webmanifest        web app manifest (název, ikona, barvy, standalone režim)
icon.svg                    vektorová ikona (záložní)
icons/icon-192.png          ikona pro plochu telefonu (Android)
icons/icon-512.png          ikona (Android / PWA)
icons/icon-maskable-512.png adaptivní ikona (Android)
icons/apple-touch-icon.png  ikona pro iOS (Přidat na plochu)
README.md                   tento návod (nepovinný)
```

Složku `icons/` nahraj celou (na GitHubu **Add file → Upload files** ji vytvoříš nahráním souborů s cestou `icons/nazev.png`, nebo ji vytvoř ručně přes **Add file → Create new file** a do názvu napiš `icons/icon-192.png` apod.). Bez `manifest.webmanifest` a složky `icons/` hra funguje dál, ale „Přidat na plochu“ nebude mít správnou ikonu ani název.

## Aktualizace existujícího repozitáře

1. Na GitHubu otevři repozitář `pulse-rally`.
2. Nahraj znovu **všech 10 funkčních souborů** podle seznamu výše (`README.md` měnit nemusíš) – vždy do kořene a s přesně těmito názvy. Pokud se soubor jmenuje např. `worker (1).js`, přejmenuj ho na `worker.js`.
   - `wrangler.jsonc` obsahuje bindingy `ROOMS` (`RoomDO`, migrace `v1`) a `TOURNAMENTS` (`TournamentDO`, migrace `v2`). Bez něj by hra pro turnaj odpověděla `REALTIME_UNAVAILABLE` a jela jen lokálně.
   - `manifest.webmanifest` a složku `icons/` přidává tato verze nově – jsou potřeba pro ikonu na ploše telefonu.
3. Po commitu Cloudflare automaticky spustí nový build a nasazení.

## První nasazení

1. GitHub → **New repository** → `pulse-rally` → **Create repository** → **uploading an existing file** → nahraj všech 12 souborů podle seznamu výše → **Commit changes**.
2. Cloudflare → **Workers & Pages → Create application → GitHub** → vyber repozitář.
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
3. **Save and Deploy** a počkej na adresu `https://pulse-rally.<subdomena>.workers.dev`.

## Novinky v této verzi

- **Denní výzva** – dlaždice na domovské obrazovce; každý den stejná sekvence míčků podle data v UTC, skóre = odpaly v řadě, dnešní rekord, série dnů a tlačítko **Sdílet výsledek**. Vše jen v localStorage telefonu.
- **Výbava** – dlaždice na domovské obrazovce; 5 míčků a 3 zvukové sady za úkoly (odpaly, perfektní zásahy, výhry, nejdelší rally, drily, série dnů). Zamčené položky ukazují podmínku a postup.
- **Vibrace, záblesk, sdílení** – vibrace při odpalu a chybě, na místech bez vibrací záblesk kurtu; **Sdílet výsledek** po zápase i u denní výzvy.
- **Bezpečnostní upozornění** – před prvním zapnutím senzorů se zobrazí „Drž telefon pevně a měj kolem sebe místo“.
- **Plocha telefonu a data** – odkazy pod dlaždicemi: **Přidat na plochu telefonu** (návod pro iOS i Android) a **Jaká data hra ukládá** (seznam klíčů v localStorage a tlačítko na smazání).

## Hra na dvou telefonech

1. Telefon A: **VYTVOŘIT KURT** – zobrazí se kód a QR.
2. Telefon B: naskenuje QR nebo zadá kód.
3. Oba potvrdí připravenost; senzory jsou volitelné (funguje i tlačítko, swipe a mezerník). Hostitel může před potvrzením přepnout obtížnost: **Klasická** (výchozí, původní hra – jen čas) nebo **Mistrovská** (navíc strana míče).
4. V Klasické stačí mávnout ve správném okamžiku. V Mistrovské sleduj, kam se posunul kruh, a mávni na tu stranu (VLEVO / VPRAVO); špatná strana = `MISSED · MIMO`.
5. Hraje se do 7 bodů, rozdíl 2. Po zápase je možná odveta.

## Turnaj pro 3–8 hráčů

1. Telefon zakladatele: **TURNAJ 3–8 HRÁČŮ** → přezdívka → **VYTVOŘIT TURNAJ**. Ukáže se kód, QR a tlačítko **Sdílet odkaz** (`?tournament=KÓD`).
2. Další 2 až 7 telefonů: naskenují QR nebo zadají kód → přezdívka → **PŘIPOJIT SE**. Lobby ukazuje, kdo je připojený (zelená tečka) a kdo je zakladatel.
3. Zakladatel klepne na **SPUSTIT TURNAJ** (nejméně 3 hráči). Pavouk se losuje podle pořadí přihlášení, kdo nemá soupeře, dostane **volný los**.
4. Hraje se vždy jeden zápas do 7 bodů (rozdíl 2). Jeho účastníci se ocitnou rovnou na kurtu, ostatní vidí kartu **Teď se hraje** s živým skóre a celý pavouk. Po výsledku se po krátké pauze spustí další zápas.
5. Kdo zavře stránku nebo ztratí signál, má **60 sekund** na návrat (stačí hru znovu otevřít). Po 60 sekundách prohrává kontumačně. Tlačítko pro odchod z turnaje znamená kontumaci okamžitě.
6. Po finále uvidí všichni šampiona; dál mohou sledovat pavouk nebo klepnout na **Domů**.

Kontrola stavu serveru: `https://pulse-rally.<subdomena>.workers.dev/health` má po nasazení obsahovat `"tournaments": true`. Bez něj turnaj pojede jen v lokálním režimu v jedné kartě prohlížeče.

Poznámka: `index.html` je celá hra včetně stylů a fontů v jednom souboru. `worker.js` je server s realtime místnostmi a turnaji. `manifest.webmanifest` a `icons/` zajišťují ikonu a název po přidání na plochu telefonu. Repozitář musí obsahovat všech 10 funkčních souborů (viz seznam nahoře).

Přidání na plochu: v **iOS Safari** otevři adresu hry → **Sdílet** → **Přidat na plochu**; v **Android Chrome** → menu **⋮** → **Přidat na plochu** / **Nainstalovat aplikaci**.
