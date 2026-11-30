# Indonesia Food Security and Vulnerability Atlas (FSVA) 2025

### National Food Security and Vulnerability Mapping at 1:50,000 Scale

## Overview

The Food Security and Vulnerability Atlas (FSVA) 2025 is a national geospatial mapping initiative designed to visualize food security conditions and identify areas vulnerable to food insecurity across Indonesia.

This project presents an interactive web mapping application that transforms geospatial data into meaningful visual insights, supporting data-driven decision-making, food security planning, and targeted intervention strategies at national and regional levels.

The FSVA provides a comprehensive spatial assessment of food security based on three fundamental dimensions: **food availability, food accessibility, and food utilization**.

## Key Features

- Interactive visualization of food security and vulnerability data
- Thematic mapping at a 1:50,000 scale
- Spatial analysis of food security indicators
- Visualization of composite food security priorities
- Geospatial data integration and processing
- Support for evidence-based policy planning and decision-making

## Food Security Assessment Framework

The FSVA 2025 assessment is based on 12 indicators across three dimensions:

### 1. Food Availability
- Normative per capita food consumption ratio to food availability
- Per capita daily energy availability ratio
- Per capita daily animal protein availability ratio
- Local government rice reserve adequacy

### 2. Food Accessibility
- Population living below the poverty line
- Food price coefficient of variation
- Prevalence of Undernourishment (PoU)

### 3. Food Utilization
- Average years of schooling for women aged 15 and above
- Percentage of households without access to clean water
- Food safety compliance rate
- Food Consumption Pattern Score (PPH)
- Prevalence of stunting among children under five

## Vulnerability Classification

The FSVA uses a six-level classification system to represent food security and vulnerability conditions.

| Priority | Classification | Color |
|---|---|---|
| 1 | Highly Vulnerable | `#6e1f1f` |
| 2 | Vulnerable | `#e85961` |
| 3 | Moderately Vulnerable | `#f4a1a7` |
| 4 | Moderately Resilient | `#c9e077` |
| 5 | Resilient | `#94c945` |
| 6 | Highly Resilient | `#3b703b` |

Red shades represent varying levels of food vulnerability, while green shades indicate food security and resilience. Darker shades represent higher levels of vulnerability or resilience.

## Analytical Levels

The FSVA framework supports three levels of spatial assessment:

- **National FSVA:** Assessment at the regency and city level
- **Provincial FSVA:** Assessment at the sub-district level
- **Regency FSVA:** Assessment at the village level

## Project Objectives

This project aims to make food security information more accessible through interactive geospatial visualization, enabling users to explore spatial patterns, understand regional disparities, and identify areas requiring priority attention.

By combining geospatial data, thematic cartography, and web mapping technologies, this project demonstrates how GIS can support public-sector decision-making and contribute to sustainable food security planning in Indonesia.

## Data Source

Food Security and Vulnerability Atlas (FSVA) 2025  
Scale: 1:50,000  
Geospatial data provided through the Indonesia Food Security Geoportal.

## Disclaimer

This project is developed for geospatial visualization and analytical purposes. The official FSVA assessment and policy recommendations remain under the authority of the relevant government institutions.

# WebGIS FSVA 2025 — Quasar Starter

Frontend-only starter: Quasar + Vue 3 + MapLibre GL + ECharts. Loads FSVA data from GeoServer WFS and uses BIG RBI VectorTileServer as the basemap.

## Run

```bash
npm install
npx quasar dev
```

Build:

```bash
npx quasar build
```

## Important

- WFS source: `https://geoportal.badanpangan.go.id/geoserver/palapa/wfs`
- Feature type: `palapa:FSVA_2025`
- BIG basemap style: `https://geoservices.big.go.id/rbi/rest/services/Hosted/Rupabumi_Indonesia/VectorTileServer/resources/styles/root.json`
- The GeoServer WFS must allow browser CORS for your deployment origin. If CORS is not enabled, browser `fetch()` will be blocked; use a backend/proxy or configure CORS at the service/web server.
- The starter discovers attribute fields from the returned GeoJSON. Confirm the actual FSVA field schema and select the intended indicator before production styling.
- PostgreSQL is not connected directly from the browser. If needed, add a small API layer or use a managed backend. Never expose DB credentials in frontend code.
