# HOLDINGS ($HOLDINGS) — A memecoin that owns stocks.

Sajten läser allt live: dagens aktie och priser från Jupiter, portfölj, köp och utbetalningar från treasury-plånboken på Solana.

## Vid launch (det enda du behöver göra)

1. Öppna `src/config.ts`.
2. Klistra in CA vid `ca: ""` och treasury-adressen vid `treasury: ""`.
3. Spara och pusha. Vercel bygger om sajten själv.

Tider (köp vid US-stängning 21:00 UTC, utbetalning vid US-öppning 14:30 UTC), minsta innehav och ticker-raden ändras i samma fil.

## Helius-nyckel (rekommenderas)

Lägg `HELIUS_API_KEY` i Vercel → Settings → Environment Variables. Utan nyckel används publik RPC och "Your share" blir en uppskattning.

## Testa med en riktig plånbok före launch

Så länge `treasury` är tom kan du öppna sajten med `?test-wallet=<adress>` för att se portfölj, köp och utbetalningar läsas från en valfri plånbok. En svart rad överst säger att det är en testvy.

## Starta lokalt

Dubbelklicka på `start.bat`.

## Var saker finns

- `src/config.ts`: CA, treasury, tider, minsta innehav, ticker-raden, färgtema.
- `src/sections/Hero.tsx`: hero och kontoutdraget.
- `src/sections/Rest.tsx`: Today's stock, Portfolio, Buys, Payouts, Your share, FAQ, footer.
- `src/lib/`: Jupiter, Solana RPC, köp/utbetalnings-tolkning och andelsberäkning.
- `api/rpc.js`: läs-relä till Helius/publik RPC. `api/holders.js`: räknar alla holders som kvalar.
