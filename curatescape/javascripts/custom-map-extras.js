//RHWS extensions of Curatescape maps, 12/13/26


function initPortSideExtras(map) {
  const cfg = window.portsideMapConfig || {};

  const runExtras = () => {
    map.setMaxBounds([[-74.115339, 40.600565], [-73.908204, 40.729350]]);

    const charts = [
      { id: 'noaa-1', url: cfg.noaa1Url },
      { id: 'noaa-2', url: cfg.noaa2Url }
    ];

    charts.forEach(c => {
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
          const el = document.createElement('div');
          el.className = 'mt-div-icon';
          el.textContent = s.SHIPNAME || 'UNKNOWN VESSEL';
          new maplibregl.Marker({ element: el })
            .setLngLat([s.LONG, s.LAT])
            .setPopup(new maplibregl.Popup().setHTML(`<strong>${el.textContent}</strong><br>${s.COURSE}&deg; at ${s.SPEED / 10} kt`))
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
  window.addEventListener('curatescape:mapready', (e) => {
    initPortSideExtras(e.detail.map);
  });
}
