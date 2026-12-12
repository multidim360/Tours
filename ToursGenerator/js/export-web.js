"use strict";

// ---------- Esporta per il web: ZIP con index.html + map.json + img/ ----------
var lastWebZipName = 'tour360-web.zip';
var lastWebTitle = 'Tour Virtuale 360°';

// Nome file sicuro per server web e repository: senza spazi, accenti o caratteri speciali
function webSlug(name){
  return String(name || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'immagine';
}

// Avvio della pagina web: legge map.json e passa la configurazione al visualizzatore
function bootFromMap(){
  fetch('map.json', { cache: 'no-cache' })
    .then(function(r){ if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function(map){
      if (!map || !map.panos || !map.panos.length) throw new Error('nessuna immagine nel file');
      if (map.title) document.title = map.title;
      tourViewer(map);
    })
    .catch(function(err){
      var local = location.protocol === 'file:';
      document.getElementById('fatalT').textContent = local ? 'Serve un server web' : 'Impossibile caricare map.json';
      document.getElementById('fatalM').textContent = local
        ? 'Aprendo index.html con un doppio clic il browser blocca la lettura di map.json e delle immagini.'
        : String(err && err.message ? err.message : err);
      document.getElementById('fatalH').textContent = local
        ? 'Carica la cartella su un sito (es. GitHub Pages) oppure, per provarla sul PC, usa l\'estensione "Live Server" di VS Code o il comando: python -m http.server'
        : 'Controlla che map.json sia nella stessa cartella di index.html.';
      document.getElementById('fatal').classList.add('show');
    });
}

function exportForWeb(zipName, title, mode, allowDl){
  loadingEl.classList.add('show');
  var files = [], paths = [];
  var pad = Math.max(2, String(panos.length).length);
  function toBlob(url){ return fetch(url).then(function(r){ return r.blob(); }); }

  prepareAllImages(mode).then(function(prepared){
    var chain = Promise.resolve();
    panos.forEach(function(p, i){
      chain = chain.then(function(){
        var r = prepared[i];
        return Promise.all([r.resized ? toBlob(r.resized) : p.file, toBlob(r.thumb)]).then(function(blobs){
          var num = String(i + 1);
          while (num.length < pad) num = '0' + num;
          var base = num + '_' + webSlug(p.name);
          var ext = r.resized ? '.jpg' : extOfPano(p);
          paths[i] = { image: 'img/' + base + ext, thumb: 'img/thumbs/' + base + '.jpg' };
          files.push({ name: paths[i].image, file: blobs[0] }, { name: paths[i].thumb, file: blobs[1] });
        });
      });
    });
    return chain;
  }).then(getThreeSource).then(function(threeSrc){
    var data = collectTourData(function(p, i){ return paths[i]; }, allowDl);
    var map = Object.assign({ version: 1, title: title }, data);
    var html = buildViewerPage(title, threeSrc, allowDl, '(' + bootFromMap.toString() + ')();');
    var entries = [
      { name: 'index.html', file: new Blob([html], { type: 'text/html' }) },
      { name: 'map.json', file: new Blob([JSON.stringify(map, null, 2)], { type: 'application/json' }) }
    ].concat(files);
    return buildZip(entries).then(function(blob){
      downloadBlob(blob, zipName);
      loadingEl.classList.remove('show'); setLoadingText('');
      if (!threeSrc){
        alert('Sito esportato. Nota: non è stato possibile includere la libreria 3D in index.html, che la caricherà da internet.');
      } else {
        flashHint('🌐 ZIP pronto: estrailo e carica il contenuto sul tuo sito', 5000);
      }
    });
  }).catch(function(err){
    loadingEl.classList.remove('show'); setLoadingText('');
    alert('Errore durante l\'esportazione: ' + (err && err.message ? err.message : err));
  });
}

function openWebExportModal(){
  if (!panos.length){ alert('Carica almeno un\'immagine prima di esportare.'); return; }
  apStop();
  var startSel = (tourStartId && panoById(tourStartId)) ? tourStartId : (panos[currentIndex] ? panos[currentIndex].id : panos[0].id);
  var startOptions = panos.map(function(p, i){
    return '<option value="' + p.id + '"' + (p.id === startSel ? ' selected' : '') + '>' + (i + 1) + ' · ' + escapeHtml(p.name) + '</option>';
  }).join('');
  var html = ''
    + '<h3>🌐 Esporta per il web</h3>'
    + '<p class="reorder-hint">Scarica uno ZIP con <b>index.html</b>, <b>map.json</b> e la cartella <b>img</b>.</p>'
    + '<label class="modal-field"><span>Titolo della pagina</span><input type="text" id="webTitle" value="' + escapeHtml(lastWebTitle) + '"></label>'
    + '<label class="modal-field"><span>Nome del file ZIP</span><input type="text" id="webZipName" value="' + escapeHtml(lastWebZipName) + '"></label>'
    + '<label class="modal-field"><span>Immagine con cui inizia il tour</span><select id="webStartId">' + startOptions + '</select></label>'
    + '<label class="modal-field"><span>Risoluzione delle immagini</span><select id="webRes">'
      + '<option value="reduced"' + (lastExportRes === 'reduced' ? ' selected' : '') + '>Ridotta, max 4096 px (consigliata per i telefoni)</option>'
      + '<option value="max"' + (lastExportRes === 'max' ? ' selected' : '') + '>Massima risoluzione (file originali)</option>'
      + '</select></label>'
    + '<label class="img-export-check"><input type="checkbox" id="webAllowDl"' + (lastExportAllowDl ? ' checked' : '') + '> Permetti ai visitatori di scaricare tutte le immagini (ZIP)</label>'
    + '<div class="modal-actions">'
    + '<button class="modal-btn ghost" id="webCancel">Annulla</button>'
    + '<button class="modal-btn primary" id="webConfirm">Scarica ZIP</button>'
    + '</div>';
  showModal(html, function(panel){
    function g(q){ return panel.querySelector(q); }
    g('#webCancel').addEventListener('click', closeModal);
    g('#webConfirm').addEventListener('click', function(){
      lastWebTitle = g('#webTitle').value.trim() || 'Tour Virtuale 360°';
      lastWebZipName = sanitizeFileName(g('#webZipName').value.trim().replace(/\.zip$/i, '') || 'tour360-web') + '.zip';
      tourStartId = g('#webStartId').value;
      lastExportRes = g('#webRes').value;
      lastExportAllowDl = g('#webAllowDl').checked;
      rebuildThumbbar();
      closeModal();
      exportForWeb(lastWebZipName, lastWebTitle, lastExportRes, lastExportAllowDl);
    });
  });
}

document.getElementById('webExportBtn').addEventListener('click', openWebExportModal);
