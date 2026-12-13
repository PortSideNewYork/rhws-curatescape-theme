//RHWS extensions of Curatescape maps, 12/13/26


function initPortSideExtras(map) {
  const cfg = window.portsideMapConfig || {};

    //if (map.getContainer().getAttribute('data-maptype') !== 'multi') return;    

    const runExtras = () => {
    map.setMaxBounds([[-74.115339, 40.600565], [-73.908204, 40.729350]]);

    [
      { id: 'noaa-1', url: cfg.noaa1Url },
      { id: 'noaa-2', url: cfg.noaa2Url }
    ].forEach(c => {
      if (c.url && !map.getSource(c.id)) {
        map.addSource(c.id, { type: 'raster', tiles: [c.url], tileSize: 256, maxzoom: 21 });
        map.addLayer({ id: c.id + '-layer', type: 'raster', source: c.id });
      }
    });

    if (!window.portsideShipsLoaded) {
      window.portsideShipsLoaded = true;
      fetch('/mtdata.json').then(r => r.json()).then(ships => {
        ships.forEach(s => {
          if (s.LONG == null || s.LAT == null) return;
          const name = s.SHIPNAME || 'UNKNOWN VESSEL';
          const el = document.createElement('div');
          el.className = 'mt-div-icon';

          const label = document.createElement('span');
          label.className = 'mt-div-icon-name';
          label.textContent = name;

          const shape = document.createElement('span');
          shape.className = 'mt-div-icon-shape';
          shape.style.display = 'inline-block';
          const stopped = s.SPEED <= 1;
          shape.textContent = stopped ? '\u25A0' : '\u25B2';
          shape.style.transform = stopped
            ? 'rotate(45deg) scale(2,2)'
            : `rotate(${s.COURSE || 0}deg) scale(1,2)`;

            el.append(label, shape);

	    var mtDate = new Date(s.TIMESTAMP);
	    var mtMoreInfo = s.MMSI ? `<span id='mtlink'><a target='_blank' href='http://www.vesselfinder.com/vessels/details/${s.MMSI}'>see more about ${name}</a></span>`: "";
	    
            const popupHtml = `<strong>${name}</strong>${mtMoreInfo}<br/>${s.COURSE ?? 0}&deg; at ${(s.SPEED || 0) / 10} kt<br/>Data rec'd ${mtDate.toLocaleString()}<br/>courtesy of <span id='mtlink'><a href='https://aisstream.io/' target='_blank'>aisstream.io</a>`;
          new maplibregl.Marker({ element: el })
            .setLngLat([s.LONG, s.LAT])
            .setPopup(new maplibregl.Popup().setHTML(popupHtml))
            .addTo(map);
        });
      });
    }
  };

  if (map.isStyleLoaded()) {
    runExtras();
  } else {
    map.once('style.load', runExtras);
    map.once('idle', runExtras);
  }
}

if (window.curatescapeMap) {
  initPortSideExtras(window.curatescapeMap);
} else {
  window.addEventListener('curatescape:mapready', e => initPortSideExtras(e.detail.map));
}
