<template>
  <div class="fsva-page">

    <!-- HEADER -->
    <nav class="navbar bg-white border-bottom shadow-sm px-3">
      <div class="d-flex align-items-center gap-3">
        <span class="icon-circle"><i class="bi bi-globe-asia-australia"></i></span>
        <div>
          <div class="fw-bold lh-sm">FSVA 2025</div>
          <div class="small text-body-secondary">
            Peta Ketahanan dan Kerentanan Pangan
          </div>
        </div>
      </div>

      <button
        type="button"
        class="btn btn-outline-secondary btn-sm"
        title="Muat ulang data"
        :disabled="loading"
        @click="loadData()"
      >
        <span v-if="loading" class="spinner-border spinner-border-sm"></span>
        <i v-else class="bi bi-arrow-clockwise"></i>
      </button>
    </nav>

    <main class="p-3">
      <div class="layout">

        <!-- SIDEBAR -->
        <aside>
          <div class="card">
            <div class="card-body">

              <h5 class="card-title mb-0">Analisis FSVA</h5>
              <div class="small text-body-secondary mb-3">
                Data WFS GeoServer · Tahun 2025
              </div>

              <!-- FIELD ANALISIS -->
              <label class="form-label small mb-1">Field analisis</label>
              <select
                v-model="selectedField"
                class="form-select form-select-sm"
                :disabled="!numericFields.length"
              >
                <option value="">(tanpa klasifikasi)</option>
                <option
                  v-for="item in numericFields"
                  :key="item.value"
                  :value="item.value"
                >
                  {{ item.label }}
                </option>
              </select>

              <!-- PENCARIAN -->
              <label class="form-label small mt-3 mb-1">
                Cari wilayah pada area peta
              </label>
              <div class="input-group input-group-sm">
                <span class="input-group-text"><i class="bi bi-search"></i></span>
                <input
                  v-model="searchText"
                  type="text"
                  class="form-control"
                  placeholder="Nama wilayah..."
                />
                <button
                  v-if="searchText"
                  type="button"
                  class="btn btn-outline-secondary"
                  @click="searchText = ''"
                >
                  <i class="bi bi-x-lg"></i>
                </button>
              </div>

              <hr />

              <!-- STATISTIK -->
              <div class="g2">
                <div class="rounded p-2 bg-success-subtle">
                  <div class="small">Fitur tampil</div>
                  <div class="fs-4 text-success-emphasis">
                    {{ filtered.length.toLocaleString('id-ID') }}
                  </div>
                </div>
                <div class="rounded p-2 bg-primary-subtle">
                  <div class="small">Field tersedia</div>
                  <div class="fs-4 text-primary-emphasis">
                    {{ fields.length }}
                  </div>
                </div>
              </div>

              <div class="small text-body-secondary mt-2">
                Total data terunduh:
                {{ geojson.features.length.toLocaleString('id-ID') }} fitur
              </div>

              <!-- GRAFIK -->
              <div class="fw-semibold mt-3">Distribusi nilai</div>
              <div ref="chartEl" class="chart"></div>

              <hr />

              <!-- LEGENDA -->
              <div class="fw-semibold">Legenda</div>
              <div
                v-for="(color, i) in palette"
                :key="i"
                class="d-flex align-items-center mt-1"
              >
                <span class="legend-swatch" :style="{ background: color }"></span>
                <span class="small">{{ legendLabels[i] }}</span>
              </div>

              <!-- EXPORT -->
              <button
                type="button"
                class="btn btn-outline-primary btn-sm w-100 mt-3"
                :disabled="!filtered.length"
                @click="exportCsv"
              >
                <i class="bi bi-download me-1"></i> Export CSV
              </button>

              <div class="small text-body-secondary mt-2">
                Data dan ekspor mengikuti area peta yang sedang ditampilkan.
              </div>

            </div>
          </div>
        </aside>

        <!-- KONTEN UTAMA -->
        <section class="min-w-0">

          <!-- PETA -->
          <div class="card map-card">
            <div ref="mapEl" class="map"></div>

            <div class="map-status">
              <i class="bi bi-layers me-1"></i>
              RBI BIG + FSVA 2025

              <span v-if="zoomTooLow">
                · Zoom &lt; {{ MIN_ZOOM }}: klik peta untuk melihat atribut (WMS).
                Perbesar ke zoom ≥ {{ MIN_ZOOM }} untuk analisis.
              </span>
              <span v-else-if="loading">· {{ loadingText }}</span>
              <span v-else>
                · {{ filtered.length.toLocaleString('id-ID') }} fitur
              </span>
            </div>
          </div>

          <!-- ANALISIS SPASIAL -->
          <div class="card mt-3">
            <div class="card-body">

              <div class="d-flex align-items-center">
                <h6 class="mb-0">Analisis spasial</h6>
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary ms-auto"
                  :disabled="!areaResult && !bufferResult"
                  @click="clearAnalysis"
                >
                  <i class="bi bi-eraser me-1"></i> Hapus hasil
                </button>
              </div>

              <div class="small text-body-secondary mb-2">
                Dihitung di browser dari data WFS yang sedang dimuat.
              </div>

              <div v-if="zoomTooLow" class="alert alert-warning py-2 small">
                Perbesar peta sampai zoom {{ MIN_ZOOM }} atau lebih agar data
                WFS dimuat dan bisa dianalisis.
              </div>

              <!-- LUASAN -->
              <div class="fw-semibold">Luasan</div>

              <button
                type="button"
                class="btn btn-outline-primary btn-sm mt-1"
                :disabled="!filtered.length || areaLoading"
                @click="runAreaAnalysis"
              >
                <span
                  v-if="areaLoading"
                  class="spinner-border spinner-border-sm me-1"
                ></span>
                <i v-else class="bi bi-rulers me-1"></i>
                Hitung luasan area peta
              </button>

              <div v-if="areaResult" class="mt-3">

                <div class="g4">
                  <div>
                    <div class="small text-body-secondary">Jumlah wilayah</div>
                    <div class="fs-5">{{ fmt(areaResult.jumlah, 0) }}</div>
                  </div>
                  <div>
                    <div class="small text-body-secondary">Luas total (km²)</div>
                    <div class="fs-5">{{ fmt(areaResult.totalKm2) }}</div>
                  </div>
                  <div>
                    <div class="small text-body-secondary">Luas total (ha)</div>
                    <div class="fs-5">{{ fmt(areaResult.totalHa, 0) }}</div>
                  </div>
                  <div v-if="areaResult.weightedMean !== null">
                    <div class="small text-body-secondary">
                      Rata-rata {{ areaResult.field }} (bobot luas)
                    </div>
                    <div class="fs-5">{{ fmt(areaResult.weightedMean) }}</div>
                  </div>
                </div>

                <div v-if="areaResult.stats" class="small mt-2">
                  {{ areaResult.field }}:
                  min {{ fmt(areaResult.stats.min) }}
                  · maks {{ fmt(areaResult.stats.max) }}
                  · rata-rata {{ fmt(areaResult.stats.mean) }}
                  · median {{ fmt(areaResult.stats.median) }}
                </div>

                <div v-if="areaResult.classes.length" class="table-responsive mt-2">
                  <table class="table table-sm table-bordered align-middle mb-0">
                    <thead class="table-light">
                      <tr>
                        <th>Kelas</th>
                        <th class="text-end">Wilayah</th>
                        <th class="text-end">Luas (km²)</th>
                        <th class="text-end">Persen</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="row in areaResult.classes" :key="row.kelas">
                        <td>
                          <span
                            class="legend-swatch"
                            :style="{ background: row.color }"
                          ></span>
                          {{ row.kelas }}
                        </td>
                        <td class="text-end">{{ fmt(row.jumlah, 0) }}</td>
                        <td class="text-end">{{ fmt(row.luas) }}</td>
                        <td class="text-end">
                          {{ fmt(areaResult.totalKm2 ? (row.luas / areaResult.totalKm2) * 100 : 0, 1) }}%
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

              </div>

              <hr />

              <!-- BUFFER -->
              <div class="fw-semibold">Buffer dan wilayah terdampak</div>

              <div class="d-flex flex-wrap align-items-center gap-3 mt-1">
                <div class="btn-group btn-group-sm" role="group">
                  <button
                    v-for="opt in modeOptions"
                    :key="opt.value"
                    type="button"
                    class="btn"
                    :class="analysisMode === opt.value ? 'btn-primary' : 'btn-outline-primary'"
                    @click="analysisMode = opt.value"
                  >
                    {{ opt.label }}
                  </button>
                </div>

                <div class="input-group input-group-sm radius-input">
                  <span class="input-group-text">Radius</span>
                  <input
                    v-model.number="bufferKm"
                    type="number"
                    class="form-control"
                    min="0.1"
                    step="1"
                  />
                  <span class="input-group-text">km</span>
                </div>
              </div>

              <div class="small text-body-secondary mt-2">{{ modeHint }}</div>

              <div v-if="bufferLoading" class="small mt-2">
                <span class="spinner-border spinner-border-sm me-2"></span>
                Menghitung buffer...
              </div>

              <div v-if="bufferResult" class="mt-3">

                <div v-if="bufferResult.incomplete" class="alert alert-warning py-2 small">
                  Buffer melewati area data yang termuat, jadi hasil bisa tidak
                  lengkap. Perkecil peta (selama zoom ≥ {{ MIN_ZOOM }}) lalu
                  ulangi analisis.
                </div>

                <div>
                  Buffer {{ fmt(bufferResult.radius, 1) }} km dari
                  <b>{{ bufferResult.sourceLabel }}</b>
                </div>

                <div class="g4 mt-2">
                  <div>
                    <div class="small text-body-secondary">Luas buffer (km²)</div>
                    <div class="fs-5">{{ fmt(bufferResult.bufferKm2) }}</div>
                  </div>
                  <div>
                    <div class="small text-body-secondary">Wilayah terkena</div>
                    <div class="fs-5">{{ fmt(bufferResult.jumlah, 0) }}</div>
                  </div>
                  <div>
                    <div class="small text-body-secondary">Luas wilayah (km²)</div>
                    <div class="fs-5">{{ fmt(bufferResult.totalLuas) }}</div>
                  </div>
                  <div>
                    <div class="small text-body-secondary">Luas irisan (km²)</div>
                    <div class="fs-5">{{ fmt(bufferResult.totalIrisan) }}</div>
                  </div>
                </div>

                <div v-if="bufferResult.stats" class="small mt-2">
                  {{ bufferResult.field }}:
                  min {{ fmt(bufferResult.stats.min) }}
                  · maks {{ fmt(bufferResult.stats.max) }}
                  · rata-rata {{ fmt(bufferResult.stats.mean) }}
                  · median {{ fmt(bufferResult.stats.median) }}
                </div>

                <div v-if="bufferResult.rows.length" class="table-responsive mt-2">
                  <table class="table table-sm table-striped table-bordered align-middle mb-0">
                    <thead class="table-light">
                      <tr>
                        <th>{{ labelField || 'Wilayah' }}</th>
                        <th class="text-end">{{ selectedField || 'Nilai' }}</th>
                        <th class="text-end">Luas (km²)</th>
                        <th class="text-end">Irisan buffer (km²)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="row in visibleBufferRows" :key="row.key">
                        <td>{{ row.label }}</td>
                        <td class="text-end">{{ fmt(row.nilai) }}</td>
                        <td class="text-end">{{ fmt(row.luas) }}</td>
                        <td class="text-end">{{ fmt(row.irisan) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div class="d-flex flex-wrap gap-2 mt-2">
                  <button
                    v-if="bufferResult.rows.length > 8"
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    @click="showAllRows = !showAllRows"
                  >
                    {{ showAllRows ? 'Tampilkan 8 teratas' : `Tampilkan semua (${bufferResult.rows.length})` }}
                  </button>

                  <button
                    type="button"
                    class="btn btn-sm btn-outline-primary"
                    :disabled="!bufferResult.rows.length"
                    @click="exportBufferCsv"
                  >
                    <i class="bi bi-download me-1"></i>
                    Export hasil buffer (CSV)
                  </button>
                </div>

              </div>

            </div>
          </div>

          <!-- INFORMASI FITUR -->
          <div v-if="selectedFeature" class="card mt-3">
            <div class="card-body">

              <div class="d-flex align-items-center mb-2">
                <h6 class="mb-0">Informasi Wilayah</h6>
                <button
                  type="button"
                  class="btn-close ms-auto"
                  aria-label="Tutup"
                  @click="selectedFeature = null"
                ></button>
              </div>

              <div class="g4">
                <div
                  v-for="(value, key) in selectedFeature.properties"
                  :key="key"
                  class="min-w-0"
                >
                  <div class="small text-body-secondary">{{ key }}</div>
                  <div class="text-truncate" :title="String(value ?? '-')">
                    {{ value ?? '-' }}
                  </div>
                </div>
              </div>

            </div>
          </div>

        </section>
      </div>

      <!-- ERROR -->
      <div
        v-if="error"
        class="alert alert-danger d-flex align-items-center gap-2 mt-3 mb-0"
      >
        <span class="flex-grow-1">{{ error }}</span>
        <button type="button" class="btn btn-sm btn-outline-danger" @click="loadData()">
          Coba lagi
        </button>
        <button type="button" class="btn-close" aria-label="Tutup" @click="error = ''"></button>
      </div>

      <!-- FOOTER -->
      <div class="small text-body-secondary mt-3">
        Sumber data: Badan Pangan Nasional (FSVA 2025)
        · Basemap: Badan Informasi Geospasial (Rupabumi Indonesia)
      </div>

    </main>
  </div>
</template>


<script setup>
import {
  computed,
  nextTick,
  onMounted,
  onBeforeUnmount,
  ref,
  shallowRef,
  watch
} from 'vue';

import {
  area as turfArea,
  bbox as turfBbox,
  booleanIntersects,
  booleanPointInPolygon,
  buffer as turfBuffer,
  featureCollection,
  intersect as turfIntersect,
  point as turfPoint,
  simplify
} from '@turf/turf';

import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as echarts from 'echarts';


// =====================================================
// 1. KONFIGURASI
// =====================================================

const WFS =
  'https://geoportal.badanpangan.go.id/geoserver/palapa/wfs';

const WMS = WFS.replace(/\/wfs$/i, '/wms');

const TYPE = 'palapa:FSVA_2025';

const BASE_STYLE =
  'https://geoservices.big.go.id/rbi/rest/services/Hosted/Rupabumi_Indonesia/VectorTileServer/resources/styles/root.json';

// Jumlah fitur per request. Coba 2000-5000.
const PAGE_SIZE = 3000;

// Jumlah request halaman yang berjalan bersamaan.
const CONCURRENCY = 4;

// Tambahan area BBOX agar geser peta kecil tidak memicu request ulang.
const BBOX_PADDING = 0.1;

// Di bawah zoom ini data WFS tidak dimuat. Yang tampil layer WMS (gambar),
// dan klik peta memakai WMS GetFeatureInfo.
const MIN_ZOOM = 7;

// Batas maksimal halaman untuk mencegah request tak berujung.
const MAX_PAGES = 100;

// Kolom unik untuk sortBy. Biarkan null agar dideteksi otomatis.
const SORT_FIELD_OVERRIDE = null;


// =====================================================
// 2. STATE
// =====================================================

const mapEl = ref(null);
const chartEl = ref(null);

const loading = ref(false);
const loadingText = ref('Memuat data...');
const error = ref('');

const geojson = shallowRef({
  type: 'FeatureCollection',
  features: []
});

const selectedFeature = shallowRef(null);
const selectedField = ref('');
const searchText = ref('');
const debouncedSearch = ref('');

const fields = ref([]);
const schemaFields = ref([]);

const currentZoom = ref(0);

const map = shallowRef(null);
const chart = shallowRef(null);

const zoomTooLow = computed(() => currentZoom.value < MIN_ZOOM);

const palette = [
  '#ffffcc',
  '#a1dab4',
  '#41b6c4',
  '#2c7fb8',
  '#253494'
];

const legendLabels = [
  'Sangat rendah',
  'Rendah',
  'Sedang',
  'Tinggi',
  'Sangat tinggi'
];


// =====================================================
// 3. MEMBACA SCHEMA GEOSERVER
// =====================================================

let schemaPromise = null;

const numericTypeNames = [
  'byte',
  'short',
  'int',
  'integer',
  'long',
  'float',
  'double',
  'decimal',
  'unsignedbyte',
  'unsignedshort',
  'unsignedint',
  'unsignedlong'
];

function isNumericType(type) {
  const typeName = String(type || '')
    .split(':')
    .pop()
    .toLowerCase();

  return numericTypeNames.includes(typeName);
}


async function loadSchema() {

  if (schemaFields.value.length) {
    return schemaFields.value;
  }

  if (schemaPromise) {
    return schemaPromise;
  }

  schemaPromise = (async () => {

    const params = new URLSearchParams({
      service: 'WFS',
      version: '2.0.0',
      request: 'DescribeFeatureType',
      typeNames: TYPE,
      outputFormat: 'application/json'
    });

    const response = await fetch(`${WFS}?${params}`);

    if (!response.ok) {
      throw new Error(
        `DescribeFeatureType HTTP ${response.status}`
      );
    }

    const data = await response.json();

    const featureTypes = Array.isArray(data.featureTypes)
      ? data.featureTypes
      : [];

    const featureType =
      featureTypes.find(item =>
        String(item.typeName || '').endsWith('FSVA_2025')
      ) || featureTypes[0];

    if (
      !featureType ||
      !Array.isArray(featureType.properties)
    ) {
      throw new Error(
        'Struktur DescribeFeatureType tidak sesuai.'
      );
    }

    // Menyaring kolom geometri.
    schemaFields.value = featureType.properties
      .filter(property => {

        if (!property.name) return false;

        const name = property.name.toLowerCase();
        const type = String(property.type || '').toLowerCase();

        const isGeometry =
          name === 'geom' ||
          name === 'the_geom' ||
          type.startsWith('gml:') ||
          type.includes('geometry');

        return !isGeometry;

      })
      .map(property => ({
        name: property.name,
        type: property.type || ''
      }));

    fields.value = schemaFields.value.map(
      field => field.name
    );

    console.info(
      '[FSVA] Schema berhasil dibaca:',
      schemaFields.value
    );

    return schemaFields.value;

  })();

  try {
    return await schemaPromise;
  } catch (err) {
    schemaPromise = null;
    throw err;
  }

}


// Menentukan kolom untuk sortBy agar pagination konsisten.
function getSortField() {

  if (SORT_FIELD_OVERRIDE) {
    return SORT_FIELD_OVERRIDE;
  }

  const names = schemaFields.value.map(field => field.name);

  const candidates = ['gid', 'fid', 'objectid', 'ogc_fid', 'id'];

  for (const candidate of candidates) {

    const found = names.find(
      name => name.toLowerCase() === candidate
    );

    if (found) return found;

  }

  return null;

}


// =====================================================
// 4. FIELD ANALISIS NUMERIK
// =====================================================

const numericFields = computed(() => {

  const schemaNumeric = new Set(
    schemaFields.value
      .filter(field => isNumericType(field.type))
      .map(field => field.name)
  );

  const candidates = fields.value.filter(field => {

    // Hindari kode wilayah dan kolom identitas.
    if (
      /^(KD|KODE|ID$|FID$|OID$|GID$|OBJECTID)/i.test(field)
    ) {
      return false;
    }

    const hasNumericValue = geojson.value.features.some(feature => {

      const value = feature.properties?.[field];

      return (
        value !== null &&
        value !== undefined &&
        value !== '' &&
        Number.isFinite(Number(value))
      );

    });

    return schemaNumeric.has(field) || hasNumericValue;

  });

  return candidates.map(field => ({
    label: field,
    value: field
  }));

});


// =====================================================
// 5. FILTER DATA
// =====================================================

let searchTimer = null;

// Pencarian di-debounce 300 ms agar tidak memanggil setData
// pada setiap ketikan.
watch(searchText, value => {

  if (searchTimer) {
    clearTimeout(searchTimer);
  }

  searchTimer = setTimeout(() => {
    debouncedSearch.value = value || '';
  }, 300);

});


const filtered = computed(() => {

  const query = debouncedSearch.value.trim().toLowerCase();

  if (!query) {
    return geojson.value.features;
  }

  return geojson.value.features.filter(feature => {

    return Object.values(feature.properties || {}).some(value =>
      String(value ?? '').toLowerCase().includes(query)
    );

  });

});


function numericValues() {

  if (!selectedField.value) {
    return [];
  }

  return filtered.value
    .map(feature =>
      feature.properties?.[selectedField.value]
    )
    .filter(value =>
      value !== null &&
      value !== undefined &&
      value !== '' &&
      Number.isFinite(Number(value))
    )
    .map(Number);

}


// =====================================================
// 6. KLASIFIKASI NILAI
// =====================================================

function breaks(values) {

  if (!values.length) {
    return [1, 2, 3, 4];
  }

  const sorted = [...values].sort(
    (a, b) => a - b
  );

  const epsilon =
    Math.max(
      Math.abs(sorted[0]),
      Math.abs(sorted[sorted.length - 1]),
      1
    ) * 1e-9;

  let previous = -Infinity;

  return [0.2, 0.4, 0.6, 0.8].map(percentile => {

    let value = sorted[
      Math.min(
        sorted.length - 1,
        Math.floor(percentile * (sorted.length - 1))
      )
    ];

    // Mencegah nilai batas yang sama.
    if (value <= previous) {
      value = previous + epsilon;
    }

    previous = value;

    return value;

  });

}


// =====================================================
// 7. STYLE POLYGON FSVA
// =====================================================

function applyStyle() {

  if (!map.value?.getLayer('fsva-fill')) {
    return;
  }

  if (!selectedField.value) {

    map.value.setPaintProperty(
      'fsva-fill',
      'fill-color',
      '#2c7fb8'
    );

    renderChart();

    return;
  }

  const b = breaks(numericValues());

  map.value.setPaintProperty(
    'fsva-fill',
    'fill-color',
    [
      'step',
      [
        'to-number',
        ['get', selectedField.value],
        -999999
      ],

      palette[0],

      b[0], palette[1],
      b[1], palette[2],
      b[2], palette[3],
      b[3], palette[4]
    ]
  );

  renderChart();

}


// =====================================================
// 8. UPDATE DATA PADA PETA
// =====================================================

function syncMapData() {

  if (map.value?.getSource('fsva')) {

    map.value
      .getSource('fsva')
      .setData({
        type: 'FeatureCollection',
        features: filtered.value
      });

  }

  applyStyle();

}


// =====================================================
// 9. GRAFIK ECHARTS
// =====================================================

function renderChart() {

  if (!chart.value) return;

  const values = numericValues();
  const b = breaks(values);

  const counts = [0, 0, 0, 0, 0];

  values.forEach(value => {

    const index = b.findIndex(
      limit => value <= limit
    );

    counts[index < 0 ? 4 : index]++;

  });

  chart.value.setOption({

    tooltip: {
      trigger: 'item'
    },

    grid: {
      left: 28,
      right: 8,
      top: 10,
      bottom: 25
    },

    xAxis: {
      type: 'category',
      data: ['1', '2', '3', '4', '5'],

      axisLabel: {
        fontSize: 10
      }
    },

    yAxis: {
      type: 'value',

      axisLabel: {
        fontSize: 10
      }
    },

    series: [{
      type: 'bar',

      data: counts.map((value, index) => ({
        value,

        itemStyle: {
          color: palette[index]
        }
      })),

      barMaxWidth: 30
    }]

  });

}


// =====================================================
// 10. EXPORT CSV
// =====================================================

function exportCsv() {

  const rows = filtered.value;
  const columns = fields.value;

  if (!rows.length) {
    error.value = 'Tidak ada data untuk diekspor.';
    return;
  }

  const csv = [

    columns.join(','),

    ...rows.map(feature =>
      columns.map(key =>
        `"${String(
          feature.properties?.[key] ?? ''
        ).replaceAll('"', '""')}"`
      ).join(',')
    )

  ].join('\r\n');

  const blob = new Blob(
    ['\ufeff' + csv],
    {
      type: 'text/csv;charset=utf-8;'
    }
  );

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = 'fsva-2025-area-peta.csv';

  anchor.click();

  URL.revokeObjectURL(url);

}


// =====================================================
// 11. BBOX
// =====================================================

function getMapBbox() {

  if (!map.value) {
    throw new Error('Map belum siap.');
  }

  const bounds = map.value.getBounds();

  const west = bounds.getWest();
  const south = bounds.getSouth();
  const east = bounds.getEast();
  const north = bounds.getNorth();

  const paddingX =
    (east - west) * BBOX_PADDING;

  const paddingY =
    (north - south) * BBOX_PADDING;

  return [

    Math.max(-180, west - paddingX),

    Math.max(-90, south - paddingY),

    Math.min(180, east + paddingX),

    Math.min(90, north + paddingY)

  ];

}


// Apakah viewport saat ini sudah sepenuhnya tercakup oleh
// BBOX yang terakhir dimuat? Jika ya, tidak perlu request lagi.
function viewportInside(bbox) {

  if (!map.value || !bbox) return false;

  const bounds = map.value.getBounds();

  return (
    bounds.getWest() >= bbox[0] &&
    bounds.getSouth() >= bbox[1] &&
    bounds.getEast() <= bbox[2] &&
    bounds.getNorth() <= bbox[3]
  );

}


// =====================================================
// 12. AMBIL DATA WFS (HALAMAN PERTAMA + PARALEL)
// =====================================================

async function fetchPage(bbox, startIndex, signal, sortField) {

  const params = new URLSearchParams({

    service: 'WFS',

    version: '2.0.0',

    request: 'GetFeature',

    typeNames: TYPE,

    outputFormat: 'application/json',

    srsName: 'EPSG:4326',

    count: String(PAGE_SIZE),

    startIndex: String(startIndex),

    // west, south, east, north dengan CRS:84 (lon, lat).
    bbox: `${bbox.join(',')},CRS:84`

  });

  // sortBy membuat urutan antar halaman stabil.
  if (sortField) {
    params.set('sortBy', sortField);
  }

  const response = await fetch(`${WFS}?${params}`, { signal });

  if (!response.ok) {
    throw new Error(`WFS HTTP ${response.status}`);
  }

  const page = await response.json();

  if (!Array.isArray(page.features)) {
    throw new Error(
      'Respons WFS bukan GeoJSON FeatureCollection. Periksa outputFormat dan respons GeoServer.'
    );
  }

  return page;

}


async function fetchAllFeatures(bbox, controller) {

  const signal = controller.signal;

  const sortField = getSortField();

  // --- Halaman pertama: untuk mengetahui total fitur ---
  const first = await fetchPage(bbox, 0, signal, sortField);

  const total = Number(first.numberMatched ?? first.totalFeatures);

  console.info('[FSVA] Halaman 1:', {
    fitur: first.features.length,
    total,
    sortField
  });

  // Semua data sudah muat dalam satu halaman.
  if (first.features.length < PAGE_SIZE) {
    return first.features;
  }

  // --- Total diketahui: ambil sisa halaman secara paralel ---
  if (Number.isFinite(total)) {

    if (first.features.length >= total) {
      return first.features;
    }

    const starts = [];

    for (let s = PAGE_SIZE; s < total; s += PAGE_SIZE) {
      starts.push(s);
    }

    if (starts.length + 1 > MAX_PAGES) {
      throw new Error(
        `Pengambilan melebihi batas ${MAX_PAGES} halaman. Perbesar peta atau batasi area pencarian.`
      );
    }

    const pages = new Array(starts.length);

    let cursor = 0;

    let done = 1;

    loadingText.value =
      `Memuat data... (${first.features.length.toLocaleString('id-ID')} / ${total.toLocaleString('id-ID')})`;

    const worker = async () => {

      while (cursor < starts.length) {

        const index = cursor++;

        const page = await fetchPage(
          bbox,
          starts[index],
          signal,
          sortField
        );

        pages[index] = page.features;

        done++;

        loadingText.value =
          `Memuat data... (halaman ${done}/${starts.length + 1})`;

      }

    };

    try {

      await Promise.all(
        Array.from(
          { length: Math.min(CONCURRENCY, starts.length) },
          worker
        )
      );

    } catch (err) {

      // Hentikan worker lain jika salah satu gagal.
      controller.abort();

      throw err;

    }

    return [first.features, ...pages].flat();

  }

  // --- Total tidak diketahui: fallback berurutan ---
  const all = [...first.features];

  let startIndex = first.features.length;

  for (let pageNumber = 2; pageNumber <= MAX_PAGES; pageNumber++) {

    const page = await fetchPage(bbox, startIndex, signal, sortField);

    all.push(...page.features);

    startIndex += page.features.length;

    if (page.features.length < PAGE_SIZE) {
      return all;
    }

  }

  throw new Error(
    `Pengambilan melebihi batas ${MAX_PAGES} halaman. Perbesar peta atau batasi area pencarian.`
  );

}


// =====================================================
// 13. LOAD DATA (ZOOM THRESHOLD + CACHE BBOX)
// =====================================================

let activeWfsController = null;

let requestSequence = 0;

let lastLoadedBbox = null;

let loadTimer = null;


function clearData() {

  geojson.value = {
    type: 'FeatureCollection',
    features: []
  };

  selectedFeature.value = null;

  syncMapData();

}


async function loadData(options = {}) {

  const force = options.force !== false;

  if (!map.value) return;

  currentZoom.value = map.value.getZoom();

  // Zoom terlalu jauh: jangan muat WFS. Layer WMS yang tampil.
  if (currentZoom.value < MIN_ZOOM) {

    activeWfsController?.abort();

    activeWfsController = null;

    requestSequence++;

    lastLoadedBbox = null;

    loading.value = false;

    error.value = '';

    clearData();

    return;

  }

  // Hindari request jika viewport masih tercakup data lama.
  if (
    !force &&
    lastLoadedBbox &&
    viewportInside(lastLoadedBbox)
  ) {
    return;
  }

  const bbox = getMapBbox();

  // Batalkan request sebelumnya.
  activeWfsController?.abort();

  const controller = new AbortController();

  activeWfsController = controller;

  const currentRequest = ++requestSequence;

  loading.value = true;

  loadingText.value = 'Memuat data...';

  error.value = '';

  try {

    // A. Schema (sekali saja)
    try {

      await loadSchema();

    } catch (schemaError) {

      console.warn(
        '[FSVA] Gagal membaca schema. Menggunakan fallback:',
        schemaError
      );

    }

    if (currentRequest !== requestSequence) {
      return;
    }

    // B. Ambil fitur
    const t0 = performance.now();

    const allFeatures = await fetchAllFeatures(bbox, controller);

    if (currentRequest !== requestSequence) {
      return;
    }

    // C. Update state
    selectedFeature.value = null;

    geojson.value = {
      type: 'FeatureCollection',
      features: allFeatures
    };

    // Fallback jika schema tidak berhasil dibaca.
    if (!fields.value.length && allFeatures.length) {

      fields.value = [
        ...new Set(
          allFeatures.flatMap(feature =>
            Object.keys(feature.properties || {})
          )
        )
      ].filter(field =>
        !['geom', 'the_geom'].includes(field.toLowerCase())
      );

    }

    // Pastikan field terpilih masih tersedia.
    const availableFields = numericFields.value;

    if (
      !availableFields.some(
        item => item.value === selectedField.value
      )
    ) {

      selectedField.value =
        availableFields[0]?.value || '';

    }

    // D. Update peta dan grafik
    syncMapData();

    lastLoadedBbox = bbox;

    console.info('[FSVA] Data berhasil dimuat:', {
      jumlahFitur: allFeatures.length,
      waktuMs: Math.round(performance.now() - t0),
      bbox,
      fieldNumerik: numericFields.value.length
    });

  } catch (err) {

    if (err.name === 'AbortError') {
      return;
    }

    if (currentRequest === requestSequence) {

      error.value =
        `Gagal mengambil data WFS: ${err.message}`;

      console.error('[FSVA] WFS error:', err);

    }

  } finally {

    if (currentRequest === requestSequence) {

      loading.value = false;

      activeWfsController = null;

    }

  }

}


// =====================================================
// 14. DEBOUNCE PERUBAHAN AREA PETA
// =====================================================

function scheduleLoadData() {

  if (loadTimer) {
    clearTimeout(loadTimer);
  }

  // Zoom langsung diperbarui agar pesan di peta responsif.
  if (map.value) {
    currentZoom.value = map.value.getZoom();
  }

  loadTimer = setTimeout(() => {

    loadData({
      force: false
    });

  }, 400);

}


// =====================================================
// 15. URL STYLE BIG VECTOR TILE
// =====================================================

function resolveStyleUrls(style, styleUrl) {

  const resolveUrl = (value) => {

    if (typeof value !== 'string') {
      return value;
    }

    const tokens = [];

    const safeValue = value.replace(
      /\{[^}]+\}/g,
      token => {

        tokens.push(token);

        return `__STYLE_TOKEN_${tokens.length - 1}__`;

      }
    );

    let resolved = new URL(
      safeValue,
      styleUrl
    ).href;

    resolved = resolved.replace(
      /__STYLE_TOKEN_(\d+)__/g,
      (_match, index) => tokens[Number(index)]
    );

    return resolved;

  };


  const serviceRoot = new URL(styleUrl);

  serviceRoot.pathname = serviceRoot.pathname.replace(
    /\/resources\/styles\/root\.json$/i,
    ''
  );

  serviceRoot.search = '';
  serviceRoot.hash = '';

  const serviceRootUrl =
    serviceRoot.href.replace(/\/?$/, '/');

  const servicePath =
    serviceRoot.pathname.replace(/\/+$/, '');


  // Sprite.
  if (typeof style.sprite === 'string') {
    style.sprite = resolveUrl(style.sprite);
  }

  // Glyphs.
  if (typeof style.glyphs === 'string') {
    style.glyphs = resolveUrl(style.glyphs);
  }


  // Sources.
  Object.entries(style.sources || {}).forEach(
    ([name, source]) => {

      if (!source || typeof source !== 'object') {
        return;
      }

      let isBigVectorTile = false;

      if (typeof source.url === 'string') {

        const resolvedSourceUrl = new URL(
          resolveUrl(source.url)
        );

        isBigVectorTile =
          resolvedSourceUrl.origin === serviceRoot.origin &&
          resolvedSourceUrl.pathname.replace(/\/+$/, '') ===
            servicePath;

        if (isBigVectorTile) {

          source.tiles = [
            `${serviceRootUrl}tile/{z}/{y}/{x}.pbf`
          ];

          delete source.url;

          console.info(
            `[BIG] Source ${name}:`,
            source.tiles[0]
          );

        } else {

          source.url = resolvedSourceUrl.href;

        }

      }


      if (Array.isArray(source.tiles)) {

        source.tiles = source.tiles.map(tile => {

          if (typeof tile !== 'string') {
            return tile;
          }

          if (/^https?:\/\//i.test(tile)) {
            return tile;
          }

          if (isBigVectorTile) {

            return new URL(
              tile,
              serviceRootUrl
            ).href;

          }

          return resolveUrl(tile);

        });

      }

    }
  );

  return style;

}


// =====================================================
// 16. MEMBERSIHKAN STYLE BIG
// =====================================================

async function getCleanBaseStyle() {

  const response = await fetch(BASE_STYLE);

  if (!response.ok) {

    throw new Error(
      `Style BIG HTTP ${response.status}`
    );

  }

  const style = await response.json();

  if (!Array.isArray(style.layers)) {

    throw new Error(
      'Style BIG tidak memiliki array layers.'
    );

  }

  const seenLayerIds = new Set();

  const duplicateLayerIds = new Set();

  style.layers = style.layers.filter(layer => {

    if (
      !layer ||
      typeof layer.id !== 'string'
    ) {
      return true;
    }

    if (seenLayerIds.has(layer.id)) {

      duplicateLayerIds.add(layer.id);

      return false;

    }

    seenLayerIds.add(layer.id);

    return true;

  });


  if (duplicateLayerIds.size) {

    console.debug(
      'Layer BIG duplikat dibuang:',
      [...duplicateLayerIds]
    );

  }

  return resolveStyleUrls(
    style,
    BASE_STYLE
  );

}


// =====================================================
// 17. INISIALISASI MAP
// =====================================================

onMounted(async () => {

  await nextTick();

  // Inisialisasi grafik.
  chart.value = echarts.init(
    chartEl.value
  );

  renderChart();


  try {

    // Ambil style RBI BIG.
    const cleanStyle = await getCleanBaseStyle();


    // Inisialisasi MapLibre.
    map.value = new maplibregl.Map({

      container: mapEl.value,

      style: cleanStyle,

      center: [117, -2],

      zoom: 4.2,

      attributionControl: true

    });

    currentZoom.value = 4.2;


    // Navigation control.
    map.value.addControl(
      new maplibregl.NavigationControl(),
      'top-right'
    );


    // Ketika style BIG selesai dimuat.
    map.value.on('load', () => {


      // Source WMS: gambar ringan untuk zoom jauh.
      map.value.addSource('fsva-wms', {

        type: 'raster',

        tiles: [
          `${WMS}?service=WMS&version=1.1.1&request=GetMap` +
          `&layers=${encodeURIComponent(TYPE)}` +
          `&styles=&format=image/png&transparent=true` +
          `&srs=EPSG:3857&width=256&height=256` +
          `&bbox={bbox-epsg-3857}`
        ],

        tileSize: 256

      });


      // Tampil hanya di bawah MIN_ZOOM.
      map.value.addLayer({

        id: 'fsva-wms',

        type: 'raster',

        source: 'fsva-wms',

        maxzoom: MIN_ZOOM,

        paint: {
          'raster-opacity': 0.75
        }

      });


      // Source FSVA (WFS GeoJSON).
      map.value.addSource('fsva', {

        type: 'geojson',

        data: geojson.value

      });


      // Layer polygon.
      map.value.addLayer({

        id: 'fsva-fill',

        type: 'fill',

        source: 'fsva',

        paint: {

          'fill-color': '#2c7fb8',

          'fill-opacity': 0.62,

          'fill-outline-color': '#ffffff'

        }

      });


      // Garis batas.
      map.value.addLayer({

        id: 'fsva-line',

        type: 'line',

        source: 'fsva',

        paint: {

          'line-color': '#334155',

          'line-width': 0.7

        }

      });


      // Source dan layer hasil analisis.
      ['analysis-buffer', 'analysis-hit', 'analysis-source'].forEach(id => {
        map.value.addSource(id, {
          type: 'geojson',
          data: EMPTY_FC
        });
      });

      map.value.addLayer({
        id: 'analysis-buffer-fill',
        type: 'fill',
        source: 'analysis-buffer',
        paint: {
          'fill-color': '#f59e0b',
          'fill-opacity': 0.18
        }
      });

      map.value.addLayer({
        id: 'analysis-buffer-line',
        type: 'line',
        source: 'analysis-buffer',
        paint: {
          'line-color': '#d97706',
          'line-width': 2,
          'line-dasharray': [2, 2]
        }
      });

      map.value.addLayer({
        id: 'analysis-hit-line',
        type: 'line',
        source: 'analysis-hit',
        paint: {
          'line-color': '#e11d48',
          'line-width': 2
        }
      });

      map.value.addLayer({
        id: 'analysis-source-line',
        type: 'line',
        source: 'analysis-source',
        filter: ['==', '$type', 'Polygon'],
        paint: {
          'line-color': '#1d4ed8',
          'line-width': 3
        }
      });

      map.value.addLayer({
        id: 'analysis-source-point',
        type: 'circle',
        source: 'analysis-source',
        filter: ['==', '$type', 'Point'],
        paint: {
          'circle-radius': 6,
          'circle-color': '#1d4ed8',
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 2
        }
      });


      // Klik peta: info wilayah atau buffer, tergantung mode.
      map.value.on('click', handleMapClick);


      map.value.on(
        'mouseenter',
        'fsva-fill',
        () => {

          map.value.getCanvas().style.cursor =
            analysisMode.value === 'info' ? 'pointer' : 'crosshair';

        }
      );


      map.value.on(
        'mouseleave',
        'fsva-fill',
        () => {

          map.value.getCanvas().style.cursor =
            analysisMode.value === 'info' ? '' : 'crosshair';

        }
      );


      // Pantau perubahan area peta.
      map.value.on(
        'moveend',
        scheduleLoadData
      );


      // Schema dibaca dulu agar daftar field langsung tersedia.
      initSchema();

      // Pemeriksaan pertama.
      loadData({
        force: true
      });

    });


    // Error MapLibre/BIG.
    map.value.on('error', event => {

      console.error(
        'MapLibre/BIG basemap error:',
        event.error || event
      );

    });


  } catch (err) {

    error.value =
      `Gagal memuat basemap BIG: ${err.message}`;

    console.error(err);

  }

});


// =====================================================
// 18. ANALISIS SPASIAL (TURF.JS)
// =====================================================

const KM2 = 1e6;

// Hitung luas irisan buffer hanya jika wilayah terkena
// tidak lebih dari batas ini (operasi intersect cukup berat).
const CLIP_LIMIT = 150;

const EMPTY_FC = {
  type: 'FeatureCollection',
  features: []
};

const modeOptions = [
  { label: 'Info wilayah', value: 'info' },
  { label: 'Buffer dari titik', value: 'point' },
  { label: 'Buffer dari wilayah', value: 'feature' }
];

const analysisMode = ref('info');
const bufferKm = ref(10);

const areaLoading = ref(false);
const bufferLoading = ref(false);

const areaResult = ref(null);
const bufferResult = ref(null);

const showAllRows = ref(false);

const visibleBufferRows = computed(() => {
  const rows = bufferResult.value?.rows || [];
  return showAllRows.value ? rows : rows.slice(0, 8);
});

const modeHint = computed(() => ({
  info: 'Klik wilayah di peta untuk melihat atributnya.',
  point: 'Klik titik mana pun di peta sebagai pusat buffer.',
  feature: 'Klik sebuah wilayah; buffer dibuat dari batas wilayah itu.'
})[analysisMode.value]);


function fmt(value, digits = 2) {

  if (value === null || value === undefined) return '-';

  const number = Number(value);

  if (!Number.isFinite(number)) return '-';

  return number.toLocaleString('id-ID', {
    maximumFractionDigits: digits
  });

}


function toNumber(value) {

  if (value === null || value === undefined || value === '') {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;

}


// Kolom nama wilayah untuk label tabel.
const labelField = computed(() => {

  const strings = schemaFields.value
    .filter(field => !isNumericType(field.type))
    .map(field => field.name);

  const preferred = strings.find(name =>
    /^(NAMOBJ|NAMA|WADMKK|WADMKC|WADMKD|NAME|KAB)/i.test(name)
  );

  return (
    preferred ||
    strings.find(name =>
      !/^(KD|KODE|ID$|FID$|OID$|GID$|OBJECTID)/i.test(name)
    ) ||
    fields.value[0] ||
    ''
  );

});


// Cache luas dan bbox per fitur agar tidak dihitung ulang.
const areaCache = new WeakMap();
const bboxCache = new WeakMap();

function featureArea(feature) {

  let value = areaCache.get(feature);

  if (value === undefined) {

    try {
      value = turfArea(feature);
    } catch {
      value = 0;
    }

    areaCache.set(feature, value);

  }

  return value;

}

function featureBbox(feature) {

  let value = bboxCache.get(feature);

  if (!value) {

    try {
      value = turfBbox(feature);
    } catch {
      value = [Infinity, Infinity, -Infinity, -Infinity];
    }

    bboxCache.set(feature, value);

  }

  return value;

}


function describeValues(values) {

  if (!values.length) return null;

  const sorted = [...values].sort((a, b) => a - b);

  const sum = sorted.reduce((total, value) => total + value, 0);

  const mid = Math.floor(sorted.length / 2);

  return {
    n: sorted.length,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mean: sum / sorted.length,
    median:
      sorted.length % 2
        ? sorted[mid]
        : (sorted[mid - 1] + sorted[mid]) / 2,
    sum
  };

}


function classIndex(value, limits) {

  const index = limits.findIndex(limit => value <= limit);

  return index < 0 ? 4 : index;

}


function nextFrame() {
  return new Promise(resolve => setTimeout(resolve, 30));
}


// Cari fitur asli (geometri utuh) di titik klik.
function findFeatureAt(lngLat) {

  const pt = turfPoint([lngLat.lng, lngLat.lat]);

  for (const feature of filtered.value) {

    const b = featureBbox(feature);

    if (
      lngLat.lng < b[0] ||
      lngLat.lng > b[2] ||
      lngLat.lat < b[1] ||
      lngLat.lat > b[3]
    ) {
      continue;
    }

    try {

      if (booleanPointInPolygon(pt, feature)) {
        return feature;
      }

    } catch {
      // Geometri tidak valid, lewati.
    }

  }

  return null;

}


function setAnalysisLayers({ buf = null, hits = [], source = null } = {}) {

  if (!map.value) return;

  map.value.getSource('analysis-buffer')
    ?.setData(buf ? featureCollection([buf]) : EMPTY_FC);

  map.value.getSource('analysis-hit')
    ?.setData(hits.length ? featureCollection(hits) : EMPTY_FC);

  map.value.getSource('analysis-source')
    ?.setData(source ? featureCollection([source]) : EMPTY_FC);

}


// ---------- Luasan area peta ----------

async function runAreaAnalysis() {

  if (!filtered.value.length) return;

  areaLoading.value = true;

  await nextTick();
  await nextFrame();

  try {

    const rows = filtered.value;
    const field = selectedField.value;
    const limits = breaks(numericValues());

    const classes = palette.map((color, index) => ({
      kelas: legendLabels[index],
      color,
      jumlah: 0,
      luas: 0
    }));

    const values = [];

    let totalKm2 = 0;
    let weighted = 0;
    let weightSum = 0;

    for (const feature of rows) {

      const km2 = featureArea(feature) / KM2;

      totalKm2 += km2;

      if (!field) continue;

      const value = toNumber(feature.properties?.[field]);

      if (value === null) continue;

      const row = classes[classIndex(value, limits)];

      row.jumlah++;
      row.luas += km2;

      values.push(value);

      weighted += value * km2;
      weightSum += km2;

    }

    areaResult.value = {
      jumlah: rows.length,
      totalKm2,
      totalHa: totalKm2 * 100,
      field,
      classes: field ? classes : [],
      stats: describeValues(values),
      weightedMean: weightSum ? weighted / weightSum : null
    };

  } catch (err) {

    error.value = `Gagal menghitung luasan: ${err.message}`;

    console.error(err);

  } finally {

    areaLoading.value = false;

  }

}


// ---------- Buffer ----------

async function runBuffer(source, kind) {

  bufferLoading.value = true;

  await nextTick();
  await nextFrame();

  try {

    const radius = Math.max(0.1, Number(bufferKm.value) || 0);

    // Sederhanakan batas wilayah (~50 m) agar buffer cepat.
    const geometry =
      kind === 'feature'
        ? simplify(source, { tolerance: 0.0005, highQuality: false })
        : source;

    const buf = turfBuffer(geometry, radius, { units: 'kilometers' });

    const bb = turfBbox(buf);

    // Cari wilayah yang beririsan dengan buffer.
    const hits = [];

    for (const feature of filtered.value) {

      if (kind === 'feature' && feature === source) continue;

      const fb = featureBbox(feature);

      if (
        fb[0] > bb[2] ||
        fb[2] < bb[0] ||
        fb[1] > bb[3] ||
        fb[3] < bb[1]
      ) {
        continue;
      }

      try {

        if (booleanIntersects(buf, feature)) {
          hits.push(feature);
        }

      } catch {
        // Geometri tidak valid, lewati.
      }

    }

    const field = selectedField.value;
    const label = labelField.value;

    const canClip = hits.length <= CLIP_LIMIT;

    let clipFailed = false;
    let totalLuas = 0;
    let totalIrisan = 0;

    const values = [];

    const rows = hits.map((feature, index) => {

      const luas = featureArea(feature) / KM2;

      totalLuas += luas;

      let irisan = null;

      if (canClip) {

        try {

          const clipped = turfIntersect(
            featureCollection([buf, feature])
          );

          irisan = clipped ? turfArea(clipped) / KM2 : 0;

          totalIrisan += irisan;

        } catch {
          clipFailed = true;
        }

      }

      const value = field
        ? toNumber(feature.properties?.[field])
        : null;

      if (value !== null) values.push(value);

      return {
        key: feature.id ?? index,
        label: label ? (feature.properties?.[label] ?? '-') : '-',
        nilai: value,
        luas,
        irisan
      };

    });

    rows.sort((a, b) => (b.irisan ?? b.luas) - (a.irisan ?? a.luas));

    const loaded = lastLoadedBbox;

    const incomplete =
      !!loaded &&
      (
        bb[0] < loaded[0] ||
        bb[1] < loaded[1] ||
        bb[2] > loaded[2] ||
        bb[3] > loaded[3]
      );

    let sourceLabel;

    if (kind === 'point') {

      const [lng, lat] = source.geometry.coordinates;

      sourceLabel = `titik ${lat.toFixed(4)}, ${lng.toFixed(4)}`;

    } else {

      sourceLabel =
        (label && source.properties?.[label]) || 'wilayah terpilih';

      selectedFeature.value = source;

    }

    showAllRows.value = false;

    bufferResult.value = {
      kind,
      radius,
      sourceLabel,
      field,
      jumlah: hits.length,
      bufferKm2: turfArea(buf) / KM2,
      totalLuas,
      totalIrisan: canClip && !clipFailed ? totalIrisan : null,
      stats: describeValues(values),
      rows,
      incomplete
    };

    setAnalysisLayers({ buf, hits, source });

  } catch (err) {

    error.value = `Gagal membuat buffer: ${err.message}`;

    console.error(err);

  } finally {

    bufferLoading.value = false;

  }

}


// ---------- Popup atribut di peta ----------

let popup = null;

function escapeHtml(value) {
  return String(value ?? '-')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function showPopup(lngLat, properties, message) {

  if (!map.value) return;

  popup?.remove();

  let html;

  if (properties && Object.keys(properties).length) {

    html =
      '<div style="max-height:220px;overflow:auto;font-size:12px">' +
      Object.entries(properties)
        .map(([key, value]) =>
          `<div><b>${escapeHtml(key)}</b>: ${escapeHtml(value)}</div>`
        )
        .join('') +
      '</div>';

  } else {

    html =
      `<div style="font-size:12px">${escapeHtml(
        message || 'Tidak ada data FSVA di titik ini.'
      )}</div>`;

  }

  popup = new maplibregl.Popup({ maxWidth: '320px' })
    .setLngLat(lngLat)
    .setHTML(html)
    .addTo(map.value);

}


// ---------- Info atribut via WMS (zoom < MIN_ZOOM) ----------

// Konversi lon/lat ke EPSG:3857.
function toMercator(lng, lat) {
  const R = 6378137;
  const x = R * (lng * Math.PI) / 180;
  const y = R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  return [x, y];
}

async function identifyWms(event) {

  showPopup(event.lngLat, null, 'Mengambil data...');

  // Gambar kecil (101 px) yang berpusat di titik klik.
  const SIZE = 101;
  const HALF = (SIZE - 1) / 2;

  // Meter per piksel (tile MapLibre 512 px).
  const resolution =
    40075016.68 / (512 * Math.pow(2, map.value.getZoom()));

  const [cx, cy] = toMercator(event.lngLat.lng, event.lngLat.lat);

  const half = HALF * resolution;

  const params = new URLSearchParams({
    service: 'WMS',
    version: '1.1.1',
    request: 'GetFeatureInfo',
    layers: TYPE,
    query_layers: TYPE,
    styles: '',
    srs: 'EPSG:3857',
    bbox: [cx - half, cy - half, cx + half, cy + half].join(','),
    width: String(SIZE),
    height: String(SIZE),
    x: String(HALF),
    y: String(HALF),
    buffer: '6',
    info_format: 'application/json',
    feature_count: '1'
  });

  const url = `${WMS}?${params}`;

  console.info('[FSVA] GetFeatureInfo:', url);

  try {

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`GetFeatureInfo HTTP ${response.status}`);
    }

    const text = await response.text();

    console.info('[FSVA] Respons GetFeatureInfo:', text.slice(0, 500));

    let data;

    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Respons bukan JSON, lihat Console.');
    }

    const feature = data.features?.[0];

    if (feature) {
      selectedFeature.value = feature;
    }

    showPopup(event.lngLat, feature?.properties || null);

  } catch (err) {

    showPopup(event.lngLat, null, `Error: ${err.message}`);

    console.error(err);

  }

}


function handleMapClick(event) {

  // Zoom jauh: ambil atribut lewat WMS.
  if (zoomTooLow.value) {

    if (analysisMode.value === 'info') {
      identifyWms(event);
    } else {
      showPopup(
        event.lngLat,
        null,
        `Perbesar peta sampai zoom ${MIN_ZOOM} atau lebih untuk analisis buffer.`
      );
    }

    return;

  }

  if (!geojson.value.features.length) {
    showPopup(
      event.lngLat,
      null,
      loading.value ? 'Data masih dimuat...' : 'Belum ada data pada area ini.'
    );
    return;
  }

  if (analysisMode.value === 'info') {

    const feature = findFeatureAt(event.lngLat);

    if (feature) {
      selectedFeature.value = feature;
    }

    showPopup(event.lngLat, feature?.properties || null);

    return;

  }

  if (analysisMode.value === 'point') {

    runBuffer(
      turfPoint([event.lngLat.lng, event.lngLat.lat]),
      'point'
    );

    return;

  }

  const feature = findFeatureAt(event.lngLat);

  if (feature) {
    runBuffer(feature, 'feature');
  } else {
    showPopup(event.lngLat, null);
  }

}


function clearAnalysis() {

  areaResult.value = null;

  bufferResult.value = null;

  setAnalysisLayers();

}


function exportBufferCsv() {

  const rows = bufferResult.value?.rows || [];

  if (!rows.length) return;

  const quote = value =>
    `"${String(value ?? '').replaceAll('"', '""')}"`;

  const csv = [

    ['wilayah', 'nilai', 'luas_km2', 'irisan_km2'].join(','),

    ...rows.map(row =>
      [row.label, row.nilai, row.luas, row.irisan]
        .map(quote)
        .join(',')
    )

  ].join('\r\n');

  const blob = new Blob(
    ['\ufeff' + csv],
    { type: 'text/csv;charset=utf-8;' }
  );

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = 'fsva-2025-hasil-buffer.csv';

  anchor.click();

  URL.revokeObjectURL(url);

}


// Kursor peta mengikuti mode analisis.
watch(analysisMode, mode => {

  if (map.value) {

    map.value.getCanvas().style.cursor =
      mode === 'info' ? '' : 'crosshair';

  }

});


// =====================================================
// 19. WATCH DAN CLEANUP
// =====================================================

async function initSchema() {

  try {

    await loadSchema();

    if (!selectedField.value && numericFields.value.length) {
      selectedField.value = numericFields.value[0].value;
    }

  } catch (err) {

    console.warn('[FSVA] Gagal membaca schema:', err);

  }

}

// Ganti field analisis: perbarui warna peta dan grafik.
watch(selectedField, () => {
  applyStyle();
});

// Perbarui data peta dan grafik ketika data/pencarian berubah.
watch(
  filtered,
  () => {
    syncMapData();
  }
);


onBeforeUnmount(() => {

  if (loadTimer) {
    clearTimeout(loadTimer);
  }

  if (searchTimer) {
    clearTimeout(searchTimer);
  }

  activeWfsController?.abort();

  popup?.remove();

  map.value?.remove();

  chart.value?.dispose();

});

</script>


<style>
.fsva-page {
  min-height: 100vh;
  background: #f8f9fa;
}

.icon-circle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #d1e7dd;
  color: #0f5132;
  font-size: 20px;
}

.layout {
  display: grid;
  grid-template-columns: minmax(280px, 340px) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

@media (max-width: 991px) {
  .layout {
    grid-template-columns: 1fr;
  }
}

.g2 {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.g4 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
}

.min-w-0 {
  min-width: 0;
}

.radius-input {
  max-width: 220px;
}

.map-card {
  position: relative;
  overflow: hidden;
}

.map {
  height: calc(100vh - 170px);
  min-height: 500px;
}

.map-status {
  position: absolute;
  left: 12px;
  bottom: 12px;
  right: 56px;
  max-width: 560px;
  background: #ffffffed;
  border-radius: 6px;
  padding: 8px 12px;
  font-size: 12px;
  box-shadow: 0 2px 8px #0002;
  pointer-events: none;
}

.chart {
  height: 180px;
  width: 100%;
}

.legend-swatch {
  display: inline-block;
  width: 14px;
  height: 14px;
  border-radius: 3px;
  margin-right: 8px;
  border: 1px solid #0002;
}
</style>