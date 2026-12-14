'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { api } from '../lib/api';
import { Incident, Vehicle } from '../lib/types';
import { subscribeToVoiceActions, VoiceActionPayload } from '../lib/voiceActions';
import {
  Map as MapIcon, Layers, Navigation, Truck, AlertTriangle, RefreshCw, Maximize2,
  Minimize2, Compass, ShieldAlert, Eye, EyeOff, CheckCircle2, MapPin
} from 'lucide-react';

interface MapViewerProps {
  highlightedPathNodeIds?: number[];
  interactive?: boolean;
  defaultView?: 'standard' | 'satellite';
  height?: string | number;
  className?: string;
}


const BASEMAP_STYLES = {
  standard: {
    version: 8,
    sources: {
      'osm-tiles': {
        type: 'raster',
        tiles: [
          'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
          'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
          'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        attribution: '© OpenStreetMap contributors',
      },
    },
    layers: [
      {
        id: 'osm-layer',
        type: 'raster',
        source: 'osm-tiles',
        minzoom: 0,
        maxzoom: 19,
      },
    ],
  },
  satellite: {
    version: 8,
    sources: {
      'esri-satellite': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        attribution: 'Tiles © Esri',
      },
      'carto-labels': {
        type: 'raster',
        tiles: [
          'https://cartodb-basemaps-a.global.ssl.fastly.net/light_only_labels/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
      },
    },
    layers: [
      {
        id: 'satellite-layer',
        type: 'raster',
        source: 'esri-satellite',
        minzoom: 0,
        maxzoom: 19,
      },
      {
        id: 'labels-layer',
        type: 'raster',
        source: 'carto-labels',
        minzoom: 0,
        maxzoom: 19,
      },
    ],
  },
};

const DEFAULT_NODES = [
  { id: 1, name: 'Guwahati Hub', lng: 91.7362, lat: 26.1445, is_hub: true, state: 'Assam' },
  { id: 2, name: 'Shillong Point', lng: 91.8833, lat: 25.5788, is_hub: false, state: 'Meghalaya' },
  { id: 3, name: 'Tawang Depot', lng: 91.8594, lat: 27.5856, is_hub: true, state: 'Arunachal Pradesh' },
  { id: 4, name: 'Itanagar Hub', lng: 93.6053, lat: 27.0844, is_hub: true, state: 'Arunachal Pradesh' },
  { id: 5, name: 'Imphal Hub', lng: 93.9368, lat: 24.8170, is_hub: true, state: 'Manipur' },
  { id: 6, name: 'Kohima Point', lng: 94.1086, lat: 25.6751, is_hub: false, state: 'Nagaland' },
  { id: 7, name: 'Aizawl Depot', lng: 92.7176, lat: 23.7271, is_hub: true, state: 'Mizoram' },
  { id: 8, name: 'Agartala Depot', lng: 91.2868, lat: 23.8315, is_hub: true, state: 'Tripura' },
  { id: 9, name: 'Gangtok Point', lng: 88.6138, lat: 27.3314, is_hub: false, state: 'Sikkim' },
  { id: 10, name: 'Silchar Junction', lng: 92.7789, lat: 24.8333, is_hub: false, state: 'Assam' },
  { id: 11, name: 'Tezpur Junction', lng: 92.7926, lat: 26.6528, is_hub: false, state: 'Assam' },
  { id: 12, name: 'Dibrugarh Hub', lng: 94.9120, lat: 27.4728, is_hub: true, state: 'Assam' },
];

const DEFAULT_EDGES = [
  { id: 1, source: 1, target: 2, road_name: 'NH-6 (Guwahati-Shillong)', cond: 'Good', risk: 0.12, blocked: false, coordinates: [[91.7362, 26.1445], [91.8000, 25.8500], [91.8833, 25.5788]] },
  { id: 2, source: 1, target: 11, road_name: 'NH-27 (Guwahati-Tezpur Expressway)', cond: 'Excellent', risk: 0.05, blocked: false, coordinates: [[91.7362, 26.1445], [92.2500, 26.4000], [92.7926, 26.6528]] },
  { id: 3, source: 11, target: 4, road_name: 'NH-15 (Tezpur-Itanagar Road)', cond: 'Good', risk: 0.08, blocked: false, coordinates: [[92.7926, 26.6528], [93.2000, 26.8500], [93.6053, 27.0844]] },
  { id: 4, source: 11, target: 12, road_name: 'NH-15 (Tezpur-Dibrugarh Highway)', cond: 'Fair', risk: 0.15, blocked: false, coordinates: [[92.7926, 26.6528], [93.8500, 27.0500], [94.9120, 27.4728]] },
  { id: 5, source: 1, target: 10, road_name: 'NH-6 (Guwahati-Silchar Corridor)', cond: 'Fair', risk: 0.28, blocked: false, coordinates: [[91.7362, 26.1445], [92.2000, 25.5000], [92.7789, 24.8333]] },
  { id: 6, source: 10, target: 5, road_name: 'NH-37 (Silchar-Imphal Highway)', cond: 'Poor', risk: 0.45, blocked: false, coordinates: [[92.7789, 24.8333], [93.3500, 24.8000], [93.9368, 24.8170]] },
  { id: 7, source: 10, target: 7, road_name: 'NH-6 (Silchar-Aizawl Road)', cond: 'Fair', risk: 0.20, blocked: false, coordinates: [[92.7789, 24.8333], [92.7500, 24.2500], [92.7176, 23.7271]] },
  { id: 8, source: 10, target: 8, road_name: 'NH-8 (Silchar-Agartala Highway)', cond: 'Good', risk: 0.10, blocked: false, coordinates: [[92.7789, 24.8333], [92.0500, 24.3000], [91.2868, 23.8315]] },
  { id: 9, source: 5, target: 6, road_name: 'NH-2 (Imphal-Kohima Highway)', cond: 'Fair', risk: 0.18, blocked: false, coordinates: [[93.9368, 24.8170], [94.0200, 25.2500], [94.1086, 25.6751]] },
  { id: 10, source: 6, target: 12, road_name: 'NH-29/2 (Kohima-Dibrugarh Line)', cond: 'Good', risk: 0.12, blocked: false, coordinates: [[94.1086, 25.6751], [94.5000, 26.5500], [94.9120, 27.4728]] },
  { id: 11, source: 11, target: 3, road_name: 'NH-13 (Bhalukpong-Tawang Alpine Pass)', cond: 'Poor', risk: 0.95, blocked: true, coordinates: [[92.7926, 26.6528], [92.3500, 27.1500], [91.8594, 27.5856]] },
  { id: 12, source: 1, target: 9, road_name: 'NH-27/10 (Guwahati-Gangtok Link)', cond: 'Good', risk: 0.22, blocked: false, coordinates: [[91.7362, 26.1445], [90.1500, 26.5000], [88.6138, 27.3314]] },
];

export default function MapViewer({
  highlightedPathNodeIds = [],
  interactive = true,
  defaultView = 'standard',
  height,
  className = '',
}: MapViewerProps) {
  const [nodes, setNodes] = useState<any[]>(DEFAULT_NODES);
  const [edges, setEdges] = useState<any[]>(DEFAULT_EDGES);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [activePathNodeIds, setActivePathNodeIds] = useState<number[]>(highlightedPathNodeIds);
  const [loading, setLoading] = useState<boolean>(true);
  const [mapType, setMapType] = useState<'standard' | 'satellite'>(defaultView);
  const [mapLoaded, setMapLoaded] = useState<boolean>(false);

  const [showIncidents, setShowIncidents] = useState(true);
  const [showVehicles, setShowVehicles] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const maplibreglRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  useEffect(() => {
    if (highlightedPathNodeIds && highlightedPathNodeIds.length > 0) {
      setActivePathNodeIds(highlightedPathNodeIds);
    }
  }, [highlightedPathNodeIds]);

  // Subscribe to allowlisted voice actions
  useEffect(() => {
    const unsubscribe = subscribeToVoiceActions((payload: VoiceActionPayload) => {
      const map = mapInstanceRef.current;
      if (!map) return;

      switch (payload.action) {
        case 'FOCUS_LOCATION':
        case 'FOCUS_INCIDENT':
        case 'FOCUS_VEHICLE':
          if (payload.data?.coordinates && Array.isArray(payload.data.coordinates)) {
            const [lng, lat] = payload.data.coordinates;
            map.flyTo({ center: [lng, lat], zoom: payload.data.zoom || 9.5, duration: 1500 });
          }
          if (payload.action === 'FOCUS_INCIDENT') setShowIncidents(true);
          if (payload.action === 'FOCUS_VEHICLE') setShowVehicles(true);
          break;

        case 'SHOW_BLOCKED_ROADS':
          setShowIncidents(true);
          if (payload.data?.coordinates && Array.isArray(payload.data.coordinates)) {
            map.flyTo({ center: payload.data.coordinates, zoom: payload.data.zoom || 7.5, duration: 1500 });
          }
          break;

        case 'SHOW_PRIMARY_ROUTE':
        case 'SHOW_ALTERNATE_ROUTE':
          if (payload.data?.highlighted_path_node_ids && Array.isArray(payload.data.highlighted_path_node_ids)) {
            setActivePathNodeIds(payload.data.highlighted_path_node_ids);
          }
          break;

        case 'SHOW_ACTIVE_ALERTS':
        case 'SHOW_AFFECTED_AREA':
          setShowIncidents(true);
          map.flyTo({ center: [92.9376, 26.2006], zoom: 7.0, duration: 1500 });
          break;

        default:
          break;
      }
    });

    return () => unsubscribe();
  }, []);


  const fetchGISData = useCallback(async () => {
    try {
      const [netRes, incRes, vehRes] = await Promise.allSettled([
        api.get('/routes/network'),
        api.get('/incidents/'),
        api.get('/vehicles/'),
      ]);

      if (netRes.status === 'fulfilled') {
        const netData = (netRes.value as any)?.data;
        if (netData?.nodes?.length > 0) {
          setNodes(netData.nodes);
          if (netData.edges?.length > 0) {
            setEdges(netData.edges);
          }
        }
      }

      if (incRes.status === 'fulfilled') {
        const incData = (incRes.value as any)?.data;
        if (Array.isArray(incData)) {
          setIncidents(incData);
        }
      }

      if (vehRes.status === 'fulfilled') {
        const vehData = (vehRes.value as any)?.data;
        if (Array.isArray(vehData)) {
          setVehicles(vehData);
        }
      }
    } catch (err) {
      console.warn('MapViewer GIS polling warning:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGISData();
    const interval = setInterval(fetchGISData, 8000);
    return () => clearInterval(interval);
  }, [fetchGISData]);

  // Initialize MapLibre
  useEffect(() => {
    if (!mapContainerRef.current) return;

    let isMounted = true;
    setMapLoaded(false);

    import('maplibre-gl').then((maplibregl) => {
      if (!isMounted || !mapContainerRef.current) return;
      maplibreglRef.current = maplibregl.default || maplibregl;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
      }

      const map = new maplibreglRef.current.Map({
        container: mapContainerRef.current,
        style: BASEMAP_STYLES[mapType] as any,
        center: [92.9376, 26.2006], // Center of Northeast India
        zoom: 6.2,
        interactive: interactive,
      });

      if (interactive) {
        map.addControl(new maplibreglRef.current.NavigationControl(), 'top-right');
      }

      map.on('load', () => {
        if (isMounted) {
          setMapLoaded(true);
        }
      });

      mapInstanceRef.current = map;
    });

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [mapType, interactive]);

  // Render & Update Vector Lines (All Roads + Highlighted Corridor Path)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapLoaded) return;

    // 1. Build Base Roads GeoJSON
    const allFeatures = edges.map((e) => {
      let coords = e.coordinates;
      if (!coords || coords.length === 0) {
        const sNode = nodes.find((n) => n.id === e.source || n.id === e.source_node_id);
        const tNode = nodes.find((n) => n.id === e.target || n.id === e.target_node_id);
        if (sNode && tNode) {
          coords = [[sNode.lng, sNode.lat], [tNode.lng, tNode.lat]];
        }
      }
      return {
        type: 'Feature',
        properties: {
          id: e.id,
          road_name: e.road_name,
          blocked: e.is_blocked || e.blocked || false,
          risk: e.risk_score || e.risk || 0,
        },
        geometry: {
          type: 'LineString',
          coordinates: coords || [],
        },
      };
    }).filter((f) => f.geometry.coordinates.length > 0);

    const baseRoadsGeoJSON = {
      type: 'FeatureCollection',
      features: allFeatures,
    };

    if (map.getSource('base-roads-source')) {
      map.getSource('base-roads-source').setData(baseRoadsGeoJSON);
    } else {
      map.addSource('base-roads-source', {
        type: 'geojson',
        data: baseRoadsGeoJSON,
      });

      map.addLayer({
        id: 'base-roads-layer',
        type: 'line',
        source: 'base-roads-source',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': [
            'case',
            ['get', 'blocked'],
            '#EF4444',
            '#0284C7',
          ],
          'line-width': ['case', ['get', 'blocked'], 3.5, 2.5],
          'line-opacity': 0.7,
          'line-dasharray': ['case', ['get', 'blocked'], ['literal', [2, 2]], ['literal', [1, 0]]],
        },
      });
    }

    // 2. Build Highlighted Calculated Path GeoJSON
    let pathCoordinates: [number, number][] = [];
    if (activePathNodeIds && activePathNodeIds.length >= 2) {
      for (let i = 0; i < activePathNodeIds.length - 1; i++) {
        const u = activePathNodeIds[i];
        const v = activePathNodeIds[i + 1];

        // Try to find edge connecting u and v
        const matchingEdge = edges.find(
          (e) =>
            ((e.source === u || e.source_node_id === u) && (e.target === v || e.target_node_id === v)) ||
            ((e.source === v || e.source_node_id === v) && (e.target === u || e.target_node_id === u))
        );

        if (matchingEdge && matchingEdge.coordinates && matchingEdge.coordinates.length > 0) {
          let segCoords = [...matchingEdge.coordinates];
          // Check orientation
          const sNode = nodes.find((n) => n.id === u);
          if (sNode && segCoords.length > 0) {
            const distStart = Math.hypot(segCoords[0][0] - sNode.lng, segCoords[0][1] - sNode.lat);
            const distEnd = Math.hypot(segCoords[segCoords.length - 1][0] - sNode.lng, segCoords[segCoords.length - 1][1] - sNode.lat);
            if (distEnd < distStart) {
              segCoords.reverse();
            }
          }
          if (pathCoordinates.length > 0) {
            pathCoordinates.push(...segCoords.slice(1));
          } else {
            pathCoordinates.push(...segCoords);
          }
        } else {
          const uNode = nodes.find((n) => n.id === u);
          const vNode = nodes.find((n) => n.id === v);
          if (uNode && vNode) {
            if (pathCoordinates.length === 0) pathCoordinates.push([uNode.lng, uNode.lat]);
            pathCoordinates.push([vNode.lng, vNode.lat]);
          }
        }
      }
    }

    const highlightGeoJSON = {
      type: 'FeatureCollection',
      features: pathCoordinates.length >= 2 ? [
        {
          type: 'Feature',
          properties: { name: 'Active Planned Safe Corridor' },
          geometry: {
            type: 'LineString',
            coordinates: pathCoordinates,
          },
        }
      ] : [],
    };

    if (map.getSource('highlighted-path-source')) {
      map.getSource('highlighted-path-source').setData(highlightGeoJSON);
    } else {
      map.addSource('highlighted-path-source', {
        type: 'geojson',
        data: highlightGeoJSON,
      });

      // Outer glow layer
      map.addLayer({
        id: 'highlighted-path-glow',
        type: 'line',
        source: 'highlighted-path-source',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#00E5FF',
          'line-width': 10,
          'line-opacity': 0.45,
        },
      });

      // Main vibrant route line
      map.addLayer({
        id: 'highlighted-path-line',
        type: 'line',
        source: 'highlighted-path-source',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#10B981',
          'line-width': 5.5,
          'line-opacity': 0.95,
        },
      });
    }

    // Auto-fit bounds if route is active
    if (pathCoordinates.length >= 2 && maplibreglRef.current) {
      try {
        const bounds = pathCoordinates.reduce(
          (b: any, coord: [number, number]) => b.extend(coord),
          new maplibreglRef.current.LngLatBounds(pathCoordinates[0], pathCoordinates[0])
        );
        map.fitBounds(bounds, { padding: 60, maxZoom: 9.5, duration: 1000 });
      } catch (err) {
        console.warn('Map fitBounds error:', err);
      }
    }

  }, [edges, nodes, activePathNodeIds, mapLoaded]);

  // Update Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const maplibregl = maplibreglRef.current;
    if (!map || !maplibregl || !mapLoaded) return;

    // Clear old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const isStartNode = (id: number) => activePathNodeIds.length > 0 && activePathNodeIds[0] === id;
    const isEndNode = (id: number) => activePathNodeIds.length > 1 && activePathNodeIds[activePathNodeIds.length - 1] === id;
    const isPathNode = (id: number) => activePathNodeIds.includes(id);

    // Add Nodes
    nodes.forEach((n) => {
      if (n.lng && n.lat) {
        const isOrigin = isStartNode(n.id);
        const isDestination = isEndNode(n.id);
        const onPath = isPathNode(n.id);

        const el = document.createElement('div');
        if (isOrigin) {
          el.className = 'w-7 h-7 rounded-full bg-emerald-500 border-2 border-white shadow-xl flex items-center justify-center font-bold text-white text-[10px] animate-bounce cursor-pointer z-20';
          el.innerHTML = 'A';
          el.title = `START: ${n.name}`;
        } else if (isDestination) {
          el.className = 'w-7 h-7 rounded-full bg-cyan-500 border-2 border-white shadow-xl flex items-center justify-center font-bold text-white text-[10px] animate-bounce cursor-pointer z-20';
          el.innerHTML = 'B';
          el.title = `DESTINATION: ${n.name}`;
        } else if (onPath) {
          el.className = 'w-5 h-5 rounded-full bg-emerald-600 border-2 border-white shadow-lg flex items-center justify-center cursor-pointer z-10';
        } else {
          el.className = `w-4 h-4 rounded-full border-2 border-white shadow-md flex items-center justify-center cursor-pointer ${
            n.is_hub ? 'bg-slate-700' : 'bg-slate-500'
          }`;
        }

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([n.lng, n.lat])
          .setPopup(
            new maplibregl.Popup({ offset: 10 }).setHTML(
              `<div class="p-2 font-sans">
                <div class="font-bold text-slate-800 text-xs">${isOrigin ? '📍 ORIGIN: ' : isDestination ? '🏁 DESTINATION: ' : ''}${n.name}</div>
                <div class="text-[11px] text-slate-500">${n.state || 'Northeast India'}</div>
              </div>`
            )
          )
          .addTo(map);
        markersRef.current.push(marker);
      }
    });

    // Add Incidents
    if (showIncidents) {
      incidents.forEach((inc) => {
        if (inc.longitude && inc.latitude) {
          const el = document.createElement('div');
          el.className = 'w-5 h-5 rounded-full bg-red-600 border-2 border-white shadow-lg flex items-center justify-center animate-pulse cursor-pointer';
          el.title = `${inc.incident_type}: ${inc.severity}`;
          const marker = new maplibregl.Marker({ element: el })
            .setLngLat([inc.longitude, inc.latitude])
            .setPopup(new maplibregl.Popup({ offset: 10 }).setHTML(`<div class="p-2 font-sans"><strong class="text-red-700">${inc.incident_type} (${inc.severity})</strong><br/><span class="text-xs text-slate-600">${inc.description || 'Hazard reported'}</span></div>`))
            .addTo(map);
          markersRef.current.push(marker);
        }
      });
    }

    // Add Vehicles
    if (showVehicles) {
      vehicles.forEach((v) => {
        if (v.longitude && v.latitude) {
          const el = document.createElement('div');
          el.className = 'w-5 h-5 rounded-full bg-cyan-600 border-2 border-white shadow-md flex items-center justify-center cursor-pointer';
          el.title = `${v.license_plate} (${v.operator_name})`;
          const marker = new maplibregl.Marker({ element: el })
            .setLngLat([v.longitude, v.latitude])
            .setPopup(new maplibregl.Popup({ offset: 10 }).setHTML(`<div class="p-2 font-sans"><strong class="text-cyan-800">${v.license_plate}</strong><br/><span class="text-xs text-slate-600">Operator: ${v.operator_name || 'Assigned Driver'}</span><br/><span class="text-[10px] text-slate-400">Speed: ${v.speed} km/h | Status: ${v.status}</span></div>`))
            .addTo(map);
          markersRef.current.push(marker);
        }
      });
    }
  }, [nodes, incidents, vehicles, showIncidents, showVehicles, activePathNodeIds, mapLoaded]);


  return (
    <div className={`relative w-full h-full rounded-2xl overflow-hidden ${className}`} style={{ height: height || '100%', minHeight: '380px' }}>
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Floating Controls */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 bg-white/90 backdrop-blur-md p-1.5 rounded-xl border border-slate-200 shadow-sm text-xs">
        <button
          onClick={() => setMapType(mapType === 'standard' ? 'satellite' : 'standard')}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-all cursor-pointer flex items-center gap-1.5"
        >
          <Layers className="w-3.5 h-3.5 text-teal-600" />
          <span>{mapType === 'standard' ? 'Satellite View' : 'Standard View'}</span>
        </button>

        <button
          onClick={() => setShowIncidents(!showIncidents)}
          className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
            showIncidents ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-slate-100 text-slate-400'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Hazards</span>
        </button>

        <button
          onClick={() => setShowVehicles(!showVehicles)}
          className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
            showVehicles ? 'bg-cyan-50 text-cyan-700 border border-cyan-200' : 'bg-slate-100 text-slate-400'
          }`}
        >
          <Truck className="w-3.5 h-3.5" />
          <span>Fleet</span>
        </button>
      </div>

      {loading && (
        <div className="absolute bottom-3 left-3 z-10 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm flex items-center gap-2 text-xs text-slate-600 font-mono">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-600" />
          <span>Syncing GIS Layers...</span>
        </div>
      )}
    </div>
  );
}
