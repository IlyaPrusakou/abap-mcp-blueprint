# rap-simulation

A basic CAP project with an in-memory SQLite database that simulates a RAP/Fiori
backend. It exposes **one CAP app with five services** (six OData endpoints,
since the two-step-reads pattern spans two back-end systems), modeled after the
example metadata in
[`mcp-blueprint/srv/metadata`](../mcp-blueprint/srv/metadata).

All services serve plain **OData V4** (CAP's default protocol) — no OData V2
adapter, drafts, or other RAP plumbing are used, to keep the project simple.

## Project layout

```
rap-simulation/
├── package.json
├── db/
│   ├── schema.cds        Records, Items, TaggedItems, RelatedEntities — shared by all services
│   └── data/*.csv         Seed data loaded into the in-memory SQLite DB
└── srv/
    ├── record-reads-service.cds        read-only Records + Items with navigation
    ├── guid-list-reads-service.cds     flat Records/Items for batch ID lookups
    ├── record-writes-service.cds (+js) writable Records + createRecord/setStatus
    ├── assignment-actions-service.cds (+js)  Records + assign/unassign actions
    └── two-step-reads-service.cds      TaggedItems, RelatedEntities (System B) + Records (System A)
```

## Services

| CAP service | OData path | Mirrors metadata file |
|---|---|---|
| `RecordReadsService` | `/odata/v4/BLUEPRINT_RECORDS_SRV` | `record-reads-metadata.xml` |
| `GuidListReadsService` | `/odata/v4/BLUEPRINT_RECORDS_LIST_SRV` | `guid-list-reads-metadata.xml` |
| `RecordWritesService` | `/odata/v4/BLUEPRINT_WRITE_SRV` | `record-writes-metadata.xml` |
| `AssignmentActionsService` | `/odata/v4/BLUEPRINT_ASSIGN_SRV` | `assignment-actions-metadata.xml` |
| `TwoStepSystemBService` | `/odata/v4/BLUEPRINT_B_SRV` | `two-step-reads-metadata.xml` (System B) |
| `TwoStepSystemAService` | `/odata/v4/BLUEPRINT_SRV` | `two-step-reads-metadata.xml` (System A) |

`RecordReadsService`, `GuidListReadsService` and `TwoStepSystemAService` all
read from the same underlying `Records`/`Items` tables — they just expose
different field subsets, as the original metadata files do. `RecordWritesService`
and `AssignmentActionsService` write to that same data, and `assignTag` /
`unassignTag` maintain the `TaggedItems` table read by `TwoStepSystemBService`.

## Simplifications vs. the original metadata

- Plain OData V4 throughout — no OData V2 wire format and no RAP draft
  (`IsActiveEntity` / `HasActiveEntity` / `HasDraftEntity`) handling.
- `Status` / `ItemStatus` use visible codes (`'O'` open, `'D'` in process,
  `'B'` blocked, `'C'` closed) instead of a literal space for "open", since a
  bare space is awkward to use in CSV seed data and URLs.
- The original `guid-list-reads-metadata.xml` and `record-reads-metadata.xml`
  both use the `BLUEPRINT_RECORDS_SRV` namespace; here the batch-read variant
  is renamed to `BLUEPRINT_RECORDS_LIST_SRV` so both services can run side by
  side.

## Running

```bash
npm install
npm run dev      # cds watch, hot reload
npm start         # cds-serve
```

The server listens on `http://localhost:4005` (see `cds.server.port` in
`package.json`). Example requests:

```
GET  /odata/v4/BLUEPRINT_RECORDS_SRV/Records?$filter=Status eq 'O'
GET  /odata/v4/BLUEPRINT_RECORDS_SRV/Records(<guid>)/to_Items
GET  /odata/v4/BLUEPRINT_RECORDS_LIST_SRV/Records?$filter=Id eq <guid> or Id eq <guid>
POST /odata/v4/BLUEPRINT_WRITE_SRV/createRecord        { "name": "...", "category": "..." }
POST /odata/v4/BLUEPRINT_WRITE_SRV/setStatus           { "id": "<guid>", "status": "D" }
POST /odata/v4/BLUEPRINT_ASSIGN_SRV/assignOwner        { "Id": "<guid>", "Owner": "JDOE" }
POST /odata/v4/BLUEPRINT_ASSIGN_SRV/assignTag          { "Id": "<guid>", "Tag": "URGENT" }
GET  /odata/v4/BLUEPRINT_B_SRV/TaggedItems?$filter=Tag eq 'URGENT'
GET  /odata/v4/BLUEPRINT_SRV/Records(<guid>)
```

The database is in-memory (`:memory:`), so it resets to the seed data in
`db/data/` on every restart.
