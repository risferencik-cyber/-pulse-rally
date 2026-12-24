# PULSE RALLY – mobilní nasazení přes GitHub + Cloudflare

Tato složka obsahuje již sestavenou hru a Worker s Durable Objects. Na GitHubu z ní vytvoř repozitář a Cloudflare Workers Builds ho nasadí bez počítače.

## 1. GitHub

1. Na telefonu otevři https://github.com a přihlas se (nebo si zdarma vytvoř účet).
2. Klepni na **+ → New repository**.
3. Název `pulse-rally`, zvol **Public** (nebo Private), nic dalšího nezaškrtávej a dej **Create repository**.
4. V prázdném repozitáři klepni na **uploading an existing file**.
5. Vyber všech **5 souborů** z této složky: `index.html`, `worker.js`, `package.json`, `wrangler.jsonc`, `README.md`.
   - Na iPhonu: v Files otevři rozbalenou složku `mobile-deploy`, dlouze podrž soubor → Vybrat → označ všechny soubory → Sdílet → GitHub (nebo použij „Choose your files“ ve webovém formuláři GitHubu).
   - Pokud výběr více souborů najednou nejde, nahraj je postupně; všechny musí být v kořeni repozitáře.
6. Dole klepni na **Commit changes**.

## 2. Cloudflare

1. Přihlas se nebo si zdarma vytvoř účet na https://dash.cloudflare.com.
2. Otevři **Workers & Pages → Create application**.
3. Zvol **GitHub** (nebo **Import a repository**), povol Cloudflare přístup k repozitáři `pulse-rally`.
4. V nastavení buildu:
   - **Build command:** `npm run build` (nebo nech prázdné)
   - **Deploy command:** `npx wrangler deploy`
5. Klepni na **Save and Deploy** a počkej na zelené potvrzení.
6. Cloudflare vypíše adresu typu `https://pulse-rally.<tvuj-subdomen>.workers.dev` – tu otevři na obou telefonech.

## 3. Hra na dvou telefonech

1. Telefon A: **VYTVOŘIT KURT** – zobrazí se kód a QR.
2. Telefon B: naskenuje QR nebo zadá kód.
3. Oba potvrdí připravenost; senzory jsou volitelné (funguje i tlačítko, swipe a mezerník).
4. Hraje se do 7 bodů, rozdíl 2. Po zápase je možná odveta.

Poznámka: `index.html` je celá hra včetně stylů a fontů v jednom souboru. `worker.js` je server s realtime místnostmi. Repozitář musí obsahovat všech 5 souborů v kořeni.
