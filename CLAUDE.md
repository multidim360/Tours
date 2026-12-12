# CLAUDE.md — App Hub

Launcher statico per web app/pagine HTML, con editor per il file `manifest.json`.
Niente build, niente dipendenze: solo HTML/CSS/JS vanilla in file singoli.

## Struttura

```
/
├── index.html          # Launcher: legge manifest.json e mostra le app per gruppi
├── manifest.js         # Copia di manifest.json per l’apertura da file:// (generata dall’editor)
├── manifest.json       # Elenco app pubblicato (generato dall'editor)
├── theme.css           # Facoltativo: tema attivo del launcher (copia di un file di themes/)
├── themes/             # Temi CSS del launcher + CLAUDE.md per crearne altri
├── admin/
│   └── index.html      # Editor del manifest (crea/modifica/scarica manifest.json)
├── assets/             # Immagini delle card (consigliato rispetto al base64)
├── apps/               # App single page HTML
└── converters/         # Convertitori single page HTML
```

## Schema di manifest.json

```jsonc
{
  "$schema": "apphub-manifest/1",
  "title": "DC Hub",                 // obbligatorio
  "subtitle": "…",                   // facoltativo
  "version": 3,                      // revisione (mostrata come R03 nel cartiglio)
  "updatedAt": "2026-12-12T11:00:00Z",
  "footer": true,                    // facoltativo: false nasconde il cartiglio in fondo (assente = visibile)
  "apps": [ /* app senza gruppo: stessa forma delle app nei gruppi */ ],
  "groups": [                        // facoltativo
    {
      "id": "convertitori",          // univoco in tutto il file
      "name": "Convertitori",        // obbligatorio
      "description": "…",            // facoltativo
      "apps": [
        {
          "id": "java-csharp",       // univoco in tutto il file
          "title": "Java → C#",      // obbligatorio
          "description": "…",        // facoltativo, max ~240 caratteri (2 righe visibili)
          "url": "converters/java-to-csharp.html", // obbligatorio, assoluto o relativo
          "image": "assets/java-csharp.webp",       // facoltativo: URL, percorso relativo o data URL
          "target": "_self"          // facoltativo: assente = nuova scheda
        }
      ]
    }
  ]
}
```

Regole:
- Percorsi relativi di `url` e `image` sono risolti rispetto alla cartella del launcher (dove sta `manifest.json`).
- App senza `url` vengono ignorate dal launcher.
- Senza `image` il launcher la cerca da sé: `og:image`, `twitter:image`, `apple-touch-icon` e favicon della pagina; per i siti esterni non leggibili (CORS) usa microlink.io, le icone standard del sito e DuckDuckGo (ricevono l’indirizzo dell’app, senza parametri, mai per host locali; `WEB_LOOKUP = false` in `index.html` li disattiva). Esito in `localStorage` (`apphub.launcher.icons`, 7 giorni; 1 giorno se non trovata).
- Se non trova nulla mostra un monogramma (iniziali del titolo) su sfondo tratteggiato; stessa cosa se l'immagine non si carica.
- I gruppi sono facoltativi: le app nell'array `apps` di primo livello non appartengono a nessun gruppo. Nel launcher compaiono in cima, senza intestazione, solo nella vista «Tutte»; nell'editor stanno sotto «Senza gruppo».
- Ordine di gruppi e app = ordine nel file.
- Niente codici/lettere su gruppi e app: i gruppi si identificano solo per nome.

## Launcher (`index.html`)

- `?manifest=percorso.json` → usa un manifest alternativo.
- `?draft=1` → mostra la bozza salvata dall'editor in `localStorage` (chiave `apphub.manifest.draft`, stessa origine).
- Legge in automatico `manifest.json` dalla root. Da `file://` il fetch è bloccato: carica `manifest.js` (stessi dati, `window.APPHUB_MANIFEST`); se manca, compare un riquadro per trascinare/selezionare il manifest.
- Scorciatoie: `/` cerca, `Esc` azzera, `Invio` apre il primo risultato.
- Preferenze (vista griglia/elenco, tema, gruppo attivo) in `localStorage` chiave `apphub.launcher.prefs`.

## Editor (`admin/index.html`)

- Bozza salvata automaticamente in `localStorage` (`apphub.manifest.draft`).
- Drag & drop: riordina gruppi e app e sposta le app tra gruppi o in «Senza gruppo» (albero a sinistra; l’elenco app al centro è anch’esso trascinabile).
- Al primo avvio (senza bozza) prova a importare `../manifest.json`.
- Importa da file, dal sito, da URL (serve CORS) o trascinando il `.json` nella pagina.
- «Cerca immagine dal link» riempie il campo immagine con la stessa ricerca del launcher (le funzioni sono duplicate nelle due pagine).
- Nelle card (launcher e anteprima) le immagini sono ridimensionate per intero dentro il riquadro 16:10 (`object-fit:contain`), senza ritagli.
- Immagini: URL/percorso oppure upload incorporato come data URL (ottimizzato a max 800px WebP).
- «Salva manifest.json» (`Ctrl+S`) fa scegliere la cartella (Chrome/Edge; negli altri browser scarica il file), vi scrive `manifest.json` e `manifest.js` e incrementa la revisione se ci sono modifiche dall'ultimo export.
- L’editor scrive solo su cartelle raggiungibili dal computer (anche di rete); su un hosting remoto i due file vanno caricati a mano. Modificando `manifest.json` a mano, `manifest.js` non si aggiorna.
- Tab JSON: modifica diretta del manifest con «Applica modifiche».

## Aggiungere un'app al launcher

1. Metti la pagina in `apps/` o `converters/` (o usa un URL esterno).
2. Opzionale: salva un'immagine 16:10 (es. 800×500) in `assets/`.
3. Aggiungi la voce in `manifest.json` (a mano o tramite l'editor), con `id` univoco in kebab-case.
4. Ogni app dovrebbe avere un link di ritorno al launcher, es. `<a href="../index.html">← Hub</a>`.

## Convenzioni di stile

- Temi del launcher: vedi `themes/CLAUDE.md`. L’editor ha un proprio stile «console» (scuro di base), indipendente dai temi.
- Linguaggio visivo di base del launcher, «tavola tecnica»: carta chiara con griglia, inchiostro nero, un solo colore d'accento (`--accent`), bordi netti (raggio 2px), crocini sulle card, cartiglio nel footer. Titoli dei gruppi marcati da una barretta d'accento a sinistra.
- Font: Inter Tight (testo) + JetBrains Mono (codici, etichette, metadati), con fallback di sistema.
- Tema chiaro/scuro tramite `[data-theme="dark"]` sulle variabili CSS in `:root`. Launcher ed editor hanno palette separate.
- Testi dell'interfaccia e commenti nel codice in italiano.
- Restare su file singoli autocontenuti: niente framework, niente bundler.
- Ogni testo proveniente dal manifest va inserito con `esc()` (escape HTML) o `textContent`.

## Pubblicazione

Qualsiasi hosting statico (NAS, IONOS, nginx). Proteggere `/admin/` con autenticazione del web server se il sito è pubblico: l'editor non ha login proprio, ma non può comunque modificare i file sul server.
