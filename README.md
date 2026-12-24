# PULSE RALLY – mobilní nasazení přes GitHub + Cloudflare

Tato složka obsahuje již sestavenou hru (s přepínačem obtížností Klasická / Mistrovská) a Worker s Durable Objects. Na GitHubu z ní vytvoř nebo aktualizuj repozitář a Cloudflare Workers Builds ho nasadí bez počítače.

## Aktualizace existujícího repozitáře

1. Na GitHubu otevři repozitář `pulse-rally`.
2. Nahraj znovu **`index.html`, `worker.js`, `package.json`, `wrangler.jsonc`** (a tento `README.md`) – všechny do kořene a s přesně těmito názvy. Pokud se soubor jmenuje např. `worker (1).js`, přejmenuj ho na `worker.js`.
3. Po commitu Cloudflare automaticky spustí nový build a nasazení.

## První nasazení

1. GitHub → **New repository** → `pulse-rally` → **Create repository** → **uploading an existing file** → nahraj všech 5 souborů → **Commit changes**.
2. Cloudflare → **Workers & Pages → Create application → GitHub** → vyber repozitář.
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
3. **Save and Deploy** a počkej na adresu `https://pulse-rally.<subdomena>.workers.dev`.

## Hra na dvou telefonech

1. Telefon A: **VYTVOŘIT KURT** – zobrazí se kód a QR.
2. Telefon B: naskenuje QR nebo zadá kód.
3. Oba potvrdí připravenost; senzory jsou volitelné (funguje i tlačítko, swipe a mezerník). Hostitel může před potvrzením přepnout obtížnost: **Klasická** (výchozí, původní hra – jen čas) nebo **Mistrovská** (navíc strana míče).
4. V Klasické stačí mávnout ve správném okamžiku. V Mistrovské sleduj, kam se posunul kruh, a mávni na tu stranu (VLEVO / VPRAVO); špatná strana = `MISSED · MIMO`.
5. Hraje se do 7 bodů, rozdíl 2. Po zápase je možná odveta.

Poznámka: `index.html` je celá hra včetně stylů a fontů v jednom souboru. `worker.js` je server s realtime místnostmi. Repozitář musí obsahovat všech 5 souborů v kořeni.
