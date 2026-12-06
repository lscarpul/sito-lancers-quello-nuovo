# Lancers Baseball Club 1982 – nuovo sito

Proposta di restyling del sito ufficiale (lancersbaseballclub.com), sito statico senza dipendenze.

Anteprima: https://lscarpul.github.io/sito-lancers-quello-nuovo/

- `index.html` e le cartelle delle sezioni (`societa/`, `squadre-senior/`, `giovanili/`, `ballpark/`, `gallery/`, `notizie/` ...): pagine generate
- `css/style.css`, `js/main.js`: stile e interazioni (menu mobile, lightbox, slider, filtri notizie)
- `images/`: grafica del sito, `media/`: foto dei contenuti, `files/`: PDF scaricabili
- `tools/`: `extract.py` estrae i contenuti dal sito WordPress in `content.json`; `build.py` rigenera tutte le pagine

Per cambiare menu, footer o layout: modificare `tools/build.py` e lanciare `python3 tools/build.py`.

## Aggiornare calendario, risultati, classifica e social

Calendario, risultati e classifica si aggiornano da soli dal sito FIBS (`tools/aggiorna_fibs.py`, lanciato da un'attività programmata di Claude due volte a settimana; GitHub Actions non si può usare perché la FIBS ne blocca i server. In `data/stagione.js` si modificano a mano solo i link social e i nomi brevi delle squadre. `build.py` scrive calendario, risultati e classifica direttamente nell'HTML (homepage e Calendario e classifica Serie B), quindi dopo ogni cambio di `data/stagione.js` va rilanciato.
La prossima partita e il conto alla rovescia compaiono in homepage quando c'è una partita futura senza punteggio.

`build.py` scrive anche `data/lancers-partite.ics`, il calendario delle partite della prima squadra (orari, campo e punteggio finale) a cui ci si iscrive dal pulsante "Aggiungi al calendario" (homepage e Calendario e classifica Serie B): iPhone/Mac con il link `webcal://`, Google Calendar con il link di iscrizione, Outlook e altri copiando l'indirizzo. L'indirizzo del feed è https://lancersbaseballclub.com/data/lancers-partite.ics (servito dal plugin WordPress): ogni volta che il plugin viene ripubblicato con dati nuovi, i calendari di chi si è iscritto si aggiornano da soli. Le gare 2 senza orario vengono messe 3 ore dopo gara 1, con una nota.

## Statistiche dei giocatori

`python3 tools/aggiorna_statistiche.py` legge dal sito FIBS le statistiche di carriera (battuta, lancio, difesa) di ogni giocatore che ha una scheda in `squadre-senior/serie-a2/` e riscrive `data/statistiche.js`. Le tabelle nelle schede sono disegnate da `js/main.js`.

## Schede delle stagioni (Piazzamenti)

`python3 tools/aggiorna_stagioni.py` legge dal sito FIBS classifica, rosa, statistiche e partite di ogni stagione dal 2016 (rose e statistiche esistono solo dal 2020) e le salva in `tools/stagioni.json`. Poi `python3 tools/build.py` genera le schede in `societa/piazzamenti/<anno>/` e i collegamenti nella pagina Piazzamenti. Senza argomenti lo script riscarica solo la stagione in corso; per una nuova stagione va aggiunta una riga a `STAGIONI` nello script.

## Statistiche per stagione

`tools/build.py` genera anche le pagine `squadre-senior/statistiche/<anno>/` (e l'elenco `squadre-senior/statistiche/`) con i dati di `tools/stagioni.json`: riepilogo di squadra, i migliori dell'anno, tabelle di battuta, lancio e difesa ordinabili e totale di squadra. I pulsanti "Statistiche" della pagina Roster Serie B portano qui invece che al sito FIBS. Per il 2016-2019 la FIBS non ha più le statistiche online (il vecchio archivio cnc.fibs.it è chiuso), quindi quelle pagine mostrano solo il riepilogo e rimandano alla scheda della stagione.

## Giocatori passati

`tools/aggiorna_statistiche.py` scarica le statistiche di carriera di tutti i giocatori comparsi nelle stagioni di `tools/stagioni.json` (non solo di quelli con una scheda scritta dalla società) e salva l'elenco in `tools/giocatori.json`. `tools/build.py` genera una scheda in `squadre-senior/giocatori/<nome>/` per chi non ha una pagina propria e l'elenco `squadre-senior/giocatori-passati/` con chi non è nella rosa dell'ultima stagione. Va lanciato dopo `aggiorna_stagioni.py`.

## Stagioni giovanili

`python3 tools/aggiorna_giovanili.py` legge dal sito FIBS classifica, partite e (quando c'è) rosa delle squadre Under 12, Under 15 e Under 18 e le salva in `tools/giovanili.json`; `tools/build.py` genera le schede in `giovanili/stagioni/<categoria>-<anno>/`. Senza argomenti aggiorna solo l'anno in corso e cerca da solo se i Lancers sono iscritti; `--tutte` riscarica tutto. Per i ragazzi non vengono mostrati l'anno di nascita né collegamenti a schede personali.

## Post Instagram in homepage

La sezione "Su Instagram" della homepage mostra gli ultimi 8 post di [@lancersbaseball1982](https://www.instagram.com/lancersbaseball1982/), letti da `data/instagram.js` (le foto sono copiate in `images/instagram/`, perché i link di Instagram scadono). Finché non ci sono post salvati compare solo il riquadro "Seguici su Instagram".
`tools/aggiorna_instagram.py` scarica i post con l'API ufficiale di Instagram e riscrive quei file; la GitHub Action `.github/workflows/instagram.yml` lo lancia tre volte al giorno (6:17, 12:17, 18:17 UTC) e una volta a settimana rinnova il token, che altrimenti scadrebbe dopo 60 giorni.
Per accenderla serve il secret `IG_TOKEN` nel repository (Settings → Secrets and variables → Actions): è il token "Instagram API with Instagram Login" dell'account, che deve essere professionale (Business o Creator). Se il rinnovo restituisce un token nuovo, il secret facoltativo `GH_PAT` (token GitHub con permesso Secrets: write) permette all'Action di salvarlo da sola.

## Team Store

Lo shop (`shop/`) è un finto e-commerce: il carrello resta nel browser e la prenotazione parte come email già compilata dal programma di posta del cliente, senza pagamento online (si paga al ritiro al campo).
Prodotti, prezzi, taglie, tabelle misure, look e posizione dei "+" sulle foto stanno in `tools/shop.json`; dopo una modifica lanciare `python3 tools/build.py`.
Le foto prodotto sono in `images/shop/p-<id>.jpg`, le foto dei look in `images/shop/look-*.jpg` (i "+" sono in percentuale di larghezza/altezza della foto).
Quando il cliente conferma, `js/shop.js` apre il suo programma di posta con un'email già compilata (destinatario `email` di `shop.json`, oggetto e dettagli dell'ordine): il cliente deve solo premere Invia.
