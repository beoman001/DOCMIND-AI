# DocMind AI — ETLAB Integration & Export Specification

## Principle

DocMind AI produces verified structured data for bulk ingestion into ETLAB systems.

## Primary Integration Interface

1. **CSV Bulk Exporter (`CsvEtlabExporter`)**: Produces flat CSV files for ETLAB bulk student import.
2. **Excel Bulk Exporter (`ExcelEtlabExporter`)**: Produces formatted `.xlsx` sheets suitable for college records.

## Human Gate Enforcement

Unverified AI extraction output is **NEVER** exported to ETLAB. Only records with status `APPROVED` + `VERIFIED` by teacher human authority enter final export files.
