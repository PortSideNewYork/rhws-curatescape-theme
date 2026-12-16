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
	toggleBtn.innerHTML = '&#9776; Map Layers'; // Or replace with your SVG/icon
	toggleBtn.style.cssText = 'display:block;width:auto;height:auto;padding:6px 12px;font-weight:600;white-space:nowrap;';

	var panel = document.createElement('div');
	panel.className = 'portside-layer-panel';
	panel.style.display = 'none';
	panel.style.flexDirection = 'column';
	panel.style.padding = '8px 12px';

	this._layers.forEach(function (layer) {
		var label = document.createElement('label');
		label.className = 'portside-layer-item';
		label.style.cssText = 'display:flex;align-items:flex-start;gap:6px;margin:4px 0;text-align:left;cursor:pointer;';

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

	var setExpanded = function (open) {
		container.classList.toggle('expanded', open);
		panel.style.display = open ? 'flex' : 'none';
		toggleBtn.style.display = open ? 'none' : 'block';
	};

	// Expand on hover (like Leaflet L.control.layers) or click for touch devices
	container.addEventListener('mouseenter', function () { setExpanded(true); });
	container.addEventListener('mouseleave', function () { setExpanded(false); });
	toggleBtn.addEventListener('click', function (e) {
		e.preventDefault();
		e.stopPropagation();
		setExpanded(panel.style.display === 'none');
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
	// Inject custom-map-extras.css into the map's Shadow DOM if present
	var rootNode = map.getContainer().getRootNode();
	if (rootNode && rootNode !== document && !rootNode.querySelector('#portside-shadow-css')) {
		var mainCssLink = document.querySelector('link[href*="custom-map-extras.css"]');
		if (mainCssLink) {
			var shadowLink = mainCssLink.cloneNode(true);
			shadowLink.id = 'portside-shadow-css';
			rootNode.appendChild(shadowLink);
		}
	};
	const cfg = window.portsideMapConfig || {};

	//if (map.getContainer().getAttribute('data-maptype') !== 'multi') return;    

	const runExtras = () => {
		var isSingleItemOrTour = (document.body.id === 'items' || document.body.id === 'tours')
			&& document.body.classList.contains('show');
		if (isSingleItemOrTour) return;
		//var maptype = map.getContainer().getAttribute('data-maptype');
		//if (maptype === 'story' || maptype === 'single' || maptype === 'tour') return;

		// Keep NOAA nautical charts on all maps (including single-story pages)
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

		// STOP HERE for single-story and tour maps so their pins and zoom aren't alteredW
		//if (maptype !== 'multi') return;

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
					var mtMoreInfo = s.MMSI ? `<span id='mtlink'><a target='_blank' href='http://www.vesselfinder.com/vessels/details/${s.MMSI}'>see more about ${name}</a></span>` : "";

					//const popupHtml = `<strong>${name}</strong>${mtMoreInfo}<br/>${s.COURSE ?? 0}&deg; at ${(s.SPEED || 0) / 10} kt<br/>Data rec'd ${mtDate.toLocaleString()}<br/>courtesy of <span id='mtlink'><a href='https://aisstream.io/' target='_blank'>aisstream.io</a>`;

					var popupHtml = '<div class="mt-div-popup"><strong>' + name + '</strong> ' + mtMoreInfo + '<br/>' +
						(s.COURSE || 0) + '&deg; at ' + ((s.SPEED || 0) / 10) + ' kt<br/>' +
						'Data rec\'d ' + mtDate.toLocaleString() + '<br/>' +
						'courtesy of <span id="mtlink"><a href="https://aisstream.io" target="_blank">aisstream.io</a></span></div>';

					new maplibregl.Marker({ element: el })
						.setLngLat([s.LONG, s.LAT])
						.setPopup(new maplibregl.Popup().setHTML(popupHtml))
						.addTo(map);
				});
			});
		}; //end if (!window.portsideShipsLoaded)


		if (!window.portsideControlsAdded) {
			window.portsideControlsAdded = true;


			var savedSelections = getSavedOverlays();
			var defaultActive = ['Red Hook History', 'Highlights']; // Change these two names if your defaults differed

			// Add the collapsible control to the top-right corner
			var collections = cfg.collections || [];
			var itemToCollection = {};
			collections.forEach(function (c) {
				(c.collitems || []).forEach(function (id) {
					itemToCollection[String(id)] = c.collname;
				});
			});

			// Determine initial checked state for every layer
			var isLayerInitiallyOn = function (layerName) {
				if (Array.isArray(savedSelections)) {
					return savedSelections.indexOf(layerName) !== -1;
				}
				return defaultActive.indexOf(layerName) !== -1;
			};

			var activeCollections = {
				'Red Hook History': isLayerInitiallyOn('Red Hook History')
			};

			collections.forEach(function (c) {
				activeCollections[c.collname] = isLayerInitiallyOn(c.collname);
			});

			var citiBikeOn = isLayerInitiallyOn('Citi Bike Stations');
			var mtaBusOn = isLayerInitiallyOn('MTA Bus Stations');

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
						if (citiBikeOn) marker.addTo(map);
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
							if (mtaBusOn) marker.addTo(map);
						});
					});
			});

			var originalPoisFeatures = null;

			function applyCollectionFilter() {
				var src = map.getSource('pois');
				if (!src) return;

				// Grab features whether Curatescape stored them under _data.geojson or _data directly
				var rawFeatures = (src._data && src._data.geojson && src._data.geojson.features)
					|| (src._data && src._data.features)
					|| null;

				if (!originalPoisFeatures && rawFeatures && rawFeatures.length > 0) {
					originalPoisFeatures = rawFeatures.slice();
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
			}

			function fetchAllGeolocatedItems() {
				var allFeatures = [];
				var seenIds = {};
				var page = 1;

				function fetchNextPage() {
					fetch('/items/browse?output=mobile-json&page=' + page)
						.then(function (r) { return r.json(); })
						.then(function (data) {
							var items = (data && data.items) || [];
							var addedThisPage = 0;

							items.forEach(function (item) {
								if (item.latitude == null || item.longitude == null || seenIds[item.id]) return;
								seenIds[item.id] = true;
								item.index = allFeatures.length;
								addedThisPage++;
								allFeatures.push({
									type: 'Feature',
									geometry: {
										type: 'Point',
										coordinates: [parseFloat(item.longitude), parseFloat(item.latitude)]
									},
									properties: item
								});
							});

							if (addedThisPage > 0) {
								page++;
								fetchNextPage();
							} else {
								originalPoisFeatures = allFeatures;
								applyCollectionFilter();
							}
						});
				}

				fetchNextPage();
			}

			// Load all pages on multi-item maps (skip single-story pages)
			if (map.getContainer().getAttribute('data-maptype') !== 'story') {
				fetchAllGeolocatedItems();
			}

			function syncLayersAndCookie() {
				var checkedNames = [];
				Object.keys(activeCollections).forEach(function (name) {
					if (activeCollections[name]) checkedNames.push(name);
				});
				if (citiBikeOn) checkedNames.push('Citi Bike Stations');
				if (mtaBusOn) checkedNames.push('MTA Bus Stations');

				saveSelectedOverlays(checkedNames);
				applyCollectionFilter();
			}

			var controlItems = [
				{
					label: 'Red Hook History',
					defaultOn: activeCollections['Red Hook History'],
					onToggle: function (checked) {
						activeCollections['Red Hook History'] = checked;
						syncLayersAndCookie();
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
					defaultOn: activeCollections[c.collname],
					onToggle: function (checked) {
						activeCollections[c.collname] = checked;
						syncLayersAndCookie();
					}
				});
			});

			controlItems.push(
				{
					label: 'Citi Bike Stations',
					defaultOn: citiBikeOn,
					onToggle: function (checked) {
						citiBikeOn = checked;
						toggleMarkerList(citiBikeMarkers, checked);
						syncLayersAndCookie();
					}
				},
				{
					label: 'MTA Bus Stations',
					defaultOn: mtaBusOn,
					onToggle: function (checked) {
						mtaBusOn = checked;
						toggleMarkerList(busStopMarkers, checked);
						syncLayersAndCookie();
					}
				}
			);

			map.addControl(new PortSideLayerControl(controlItems), 'top-right');

			var waitForPois = setInterval(function () {
				var src = map.getSource('pois');
				if (src && src._data && src._data.geojson && src._data.geojson.features && src._data.geojson.features.length > 0) {
					clearInterval(waitForPois);
					applyCollectionFilter();
				}
			}, 200);

			function getSavedOverlays() {
				var match = document.cookie.match(/(?:^|;\s*)selectedoverlays=([^;]*)/);
				if (!match) return null;
				try {
					return JSON.parse(decodeURIComponent(match[1]));
				} catch (e) {
					return null;
				}
			}

			function saveSelectedOverlays(selectedNames) {
				document.cookie = 'selectedoverlays=' + encodeURIComponent(JSON.stringify(selectedNames)) + '; path=/; max-age=2592000';
			}

		}; // end if (!window.portsideControlsAdded)

		// Add dismissible About overlay on the homepage
		var isHome = document.body.id === 'home' || document.body.classList.contains('home');
		var mapWrapper = map.getContainer();
		var alreadyDismissed = sessionStorage.getItem('portsideAboutDismissed') === '1';

		if (isHome && !alreadyDismissed && !mapWrapper.querySelector('#portside-about-overlay')) {
			var aboutText = (window.portsideMapConfig && window.portsideMapConfig.aboutText) || '';
			var ownerLink = (window.portsideMapConfig && window.portsideMapConfig.ownerLink) || '';
			var aboutUrl = (window.portsideMapConfig && window.portsideMapConfig.aboutUrl) || '';
			if (aboutText) {
				if (getComputedStyle(mapWrapper).position === 'static') {
					mapWrapper.style.position = 'relative';
				}

//								$html .= '<span class="sponsor">'.__('A project by').' <span class="sponsor-name">'.mh_owner_link().'</span></span>';

				var overlay = document.createElement('div');
				overlay.id = 'portside-about-overlay';
				overlay.innerHTML =
					'<div class="portside-about-inner">' +
					'<button type="button" class="portside-about-close" aria-label="Close">&times;</button>' +
					'<div class="sponsor">A project by <span class="sponsor-name">' + ownerLink + '</span></div>' +
					aboutText +
					'<p class="view-more-link"><a href="' + aboutUrl + '">More about this site</a></p>' +
					'<hr/>' +
					'<p class="portside-about-dismiss-hint">Click anywhere to explore the map</p>' +
					'</div>';

				overlay.addEventListener('click', function (e) {
					if (e.target.closest('a')) return;
					e.stopPropagation();
					sessionStorage.setItem('portsideAboutDismissed', '1');
					overlay.style.opacity = '0';
					setTimeout(function () { overlay.remove(); }, 250);
				});

				mapWrapper.appendChild(overlay);
			}
		}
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
