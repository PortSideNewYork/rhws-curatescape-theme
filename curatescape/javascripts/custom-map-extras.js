//RHWS extensions of Curatescape maps, 12/13/26


// Custom collapsible top-right layer switcher (replaces L.control.layers)
function PortSideLayerControl(layers) {
  this._layers = layers;
}

PortSideLayerControl.prototype.onAdd = function (map) {
  this._map = map;
  var container = document.createElement('div');
  container.className = 'maplibregl-ctrl maplibregl-ctrl-group portside-layer-ctrl';

  var toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'portside-layer-toggle';
  toggleBtn.title = 'Map Layers & Filters';
  toggleBtn.innerHTML = '&#9776; Layers'; // Or replace with your SVG/icon

  var panel = document.createElement('div');
  panel.className = 'portside-layer-panel';

  this._layers.forEach(function (layer) {
    var label = document.createElement('label');
    label.className = 'portside-layer-item';

    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!layer.defaultOn;
    cb.addEventListener('change', function () {
      layer.onToggle(cb.checked);
    });

    label.appendChild(cb);
    var span = document.createElement('span');
    span.innerHTML = ' ' + layer.label;
    label.appendChild(span);
    panel.appendChild(label);
  });

  // Expand on hover (like Leaflet L.control.layers) or click for touch devices
  container.addEventListener('mouseenter', function () {
    container.classList.add('expanded');
  });
  container.addEventListener('mouseleave', function () {
    container.classList.remove('expanded');
  });
  toggleBtn.addEventListener('click', function (e) {
    e.preventDefault();
    container.classList.toggle('expanded');
  });

  container.appendChild(toggleBtn);
  container.appendChild(panel);
  this._container = container;
  return container;
};

PortSideLayerControl.prototype.onRemove = function () {
  this._container.parentNode.removeChild(this._container);
  this._map = undefined;
};



// Optional: put after "const config line" the line below if you only want extras on the main multi-story map
// if (map.getContainer().getAttribute('data-maptype') !== 'multi') return;

function initPortSideExtras(map) {
  const cfg = window.portsideMapConfig || {};

    //if (map.getContainer().getAttribute('data-maptype') !== 'multi') return;    

  const runExtras = () => {
      map.setMaxBounds([[-74.115339, 40.600565], [-73.908204, 40.729350]]);

      var beforeLayer = map.getLayer('clusters')
	  ? 'clusters'
	  : (map.getLayer('unclustered-point') ? 'unclustered-point' : undefined);
      
      [
	  { id: 'noaa-1', url: cfg.noaa1Url },
	  { id: 'noaa-2', url: cfg.noaa2Url }
      ].forEach(c => {
	  if (c.url && !map.getSource(c.id)) {
              map.addSource(c.id, { type: 'raster', tiles: [c.url], tileSize: 256, maxzoom: 21 });
              map.addLayer({ id: c.id + '-layer', type: 'raster', source: c.id }, beforeLayer);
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
    }; //end if (!window.portsideShipsLoaded)


if (!window.portsideControlsAdded) {
  window.portsideControlsAdded = true;

  var citiBikeMarkers = [];
  var busStopMarkers = [];
  var shipMarkers = []; // Push your AIS markers into this array if you want a toggle for them too

  var toggleMarkerList = function (list, show) {
    list.forEach(function (m) {
      show ? m.addTo(map) : m.remove();
    });
  };

  // Load Citi Bike markers into memory (hidden until toggled on)
  fetch('/citibike_stations.json')
    .then(function (r) { return r.json(); })
    .then(function (stations) {
      stations.forEach(function (st) {
        var el = document.createElement('img');
        el.src = st.is_renting === 0 ? cfg.citiBikePlanned : cfg.citiBikeInService;
        el.style.width = '33px';
        el.style.height = '42px';
        var marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([st.lon, st.lat])
          .setPopup(new maplibregl.Popup().setHTML(
            '<strong>Citi Bike: ' + st.name + '</strong><br>' +
            'Bikes: ' + st.num_bikes_available + ' | Docks: ' + st.num_docks_available
          ));
        citiBikeMarkers.push(marker);
      });
    });

  // Load MTA Bus markers into memory (hidden until toggled on)
  var seenStops = {};
  ['/mta_nyct_b57.json', '/mta_nyct_b61.json'].forEach(function (feed) {
    fetch(feed)
      .then(function (r) { return r.json(); })
      .then(function (payload) {
        var stops = payload.data.references.stops || [];
        stops.forEach(function (stop) {
          if (seenStops[stop.id]) return;
          seenStops[stop.id] = true;
          var el = document.createElement('img');
          el.src = cfg.mtaLogo;
          el.style.height = '18px';
          var marker = new maplibregl.Marker({ element: el })
            .setLngLat([stop.lon, stop.lat])
            .setPopup(new maplibregl.Popup().setHTML(
              '<strong>' + stop.name + '</strong><br>Headed ' + (stop.direction || '')
            ));
          busStopMarkers.push(marker);
        });
      });
  });

  // Add the collapsible control to the top-right corner
  var collections = cfg.collections || [];
    var itemToCollection = {};
    collections.forEach(function (c) {
	(c.collitems || []).forEach(function (id) {
	    itemToCollection[String(id)] = c.collname;
	});
    });

    var activeCollections = { 'Red Hook History': true };
    collections.forEach(function (c) {
	activeCollections[c.collname] = true;
    });

    var originalPoisFeatures = null;
    
function applyCollectionFilter() {
    var src = map.getSource('pois');
    if (!src) return;

    // Cache the original 207+ features on first run
    if (!originalPoisFeatures && src._data && src._data.geojson && src._data.geojson.features) {
      originalPoisFeatures = src._data.geojson.features.slice();
    }
    if (!originalPoisFeatures) return;

    var filteredFeatures = originalPoisFeatures.filter(function (f) {
      var itemId = String((f.properties && f.properties.id) || f.id || '');
      var collName = itemToCollection[itemId] || 'Red Hook History';
      return !!activeCollections[collName];
    });

    src.setData({
      type: 'FeatureCollection',
      features: filteredFeatures
    });
};

    var controlItems = [
    {
      label: 'Red Hook History',
      defaultOn: true,
      onToggle: function (checked) {
        activeCollections['Red Hook History'] = checked;
        applyCollectionFilter();
      }
    }
  ];

  collections.forEach(function (c) {
    if (!c.collname || c.collname === 'none') return;
    var labelHtml = c.collname === 'Maps'
      ? 'Maps / <a href="/maps" style="font-weight:bold;color:blue;">click to see more MAPS</a>'
      : c.collname;

    controlItems.push({
      label: labelHtml,
      defaultOn: true,
      onToggle: function (checked) {
        activeCollections[c.collname] = checked;
        applyCollectionFilter();
      }
    });
  });

  controlItems.push(
    {
      label: 'Citi Bike Stations',
      defaultOn: false,
      onToggle: function (checked) { toggleMarkerList(citiBikeMarkers, checked); }
    },
    {
      label: 'MTA Bus Stations',
      defaultOn: false,
      onToggle: function (checked) { toggleMarkerList(busStopMarkers, checked); }
    }
  );

  map.addControl(new PortSideLayerControl(controlItems), 'top-right');
}; // end if (!window.portsideControlsAdded)

  }; // end runExtras()

  if (map.isStyleLoaded()) {
    runExtras();
  } else {
    map.once('style.load', runExtras);
    map.once('idle', runExtras);
  }
} //end initPortSideExtras

if (window.curatescapeMap) {
  initPortSideExtras(window.curatescapeMap);
} else {
  window.addEventListener('curatescape:mapready', e => initPortSideExtras(e.detail.map));
}
