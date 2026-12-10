# Rutina de la setmana

Taules › Nova taula › **Taules fetes** (Prèmium): a dalt de tot surt la rutina de la setmana. Es llegeix de
`public/rutina-setmana.json` a la web publicada (també des de l'app Android, sense haver de fer un build nou).

## Com se n'afegeix una (la prepara Claude)

1. Afegir una entrada a `rutines` amb:
   - `id` i `desde`: el **dilluns** que comença (AAAA-MM-DD). Surt l'última que ja ha començat.
   - `icon`: un nom d'icona de `src/ui/icons.ts` (`bolt`, `flame`, `heart`, `sun`, `target`…).
   - `nom` i `desc` en `ca`, `es`, `en`, `gl` i `eu` (escrits a mà).
   - `routine`: igual que les taules fetes (`src/data/templates.ts`): `[id de l'exercici, segons]` per bloc, i `rounds` si cal.
2. `npx vitest run tests/weeklyRoutine.test.ts`: comprova dilluns, idiomes, que els exercicis existeixen al seu bloc i
   que dura de 10 a 40 minuts.
3. Commit i push: es publica amb la web en un parell de minuts. No cal entrada a les novetats (és contingut, no un canvi de l'app).

Es poden deixar preparades unes quantes setmanes d'una vegada.

## Per a Instagram

«La tens a l'app: Nova taula › Taules fetes › Rutina de la setmana» (és Prèmium).

## Calendari

| Dilluns | Rutina | Minuts |
| --- | --- | --- |
| 14 de desembre | Cos sencer exprés | 15 |
| 21 de desembre | Crema els torrons | 16 |
| 28 de desembre | Core i esquena forta | 13 |
| 4 de gener | Comença l'any amb força | 15 |
