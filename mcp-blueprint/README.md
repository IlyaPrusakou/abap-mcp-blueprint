# CAP MCP Blueprint

Minimal, production-shaped **CAP-based MCP server** that proxies one or more
SAP OData back-ends as AI-callable tools.  
Clone it, swap the service paths, rename the handlers — and you have a working
MCP server for any SAP OData API.

---

## Project layout

```
mcp-blueprint/
├── package.json               CAP project + MCP plugin config
├── .env.example               Copy to .env and fill in your credentials
├── .gitignore
├── README.md
└── srv/
    ├── main-service.cds       Service definition — entity schema, functions, actions
    ├── main-service.js        Service impl — registers every handler with this.on()
    ├── credentials.js         Multi-strategy credential loader
    ├── lib/
    │   └── http.js            Axios client factory, CSRF helper, OData utilities
    ├── handlers/
    │   ├── record-reads.js        Basic filtered GET + navigation property
    │   ├── record-writes.js       POST with CSRF token + OData function import
    │   ├── guid-list-reads.js     Comma-separated ID list → OR-filter (batch)
    │   ├── assignment-actions.js  Shared helper + paired assign / unassign actions
    │   └── two-step-reads.js      Correlated multi-step lookup across two services
    └── metadata/
        ├── record-reads-metadata.xml         Records + Items with navigation
        ├── record-writes-metadata.xml        Draft-enabled write service + FunctionImports
        ├── guid-list-reads-metadata.xml      Records + addressable Items for OR-filter
        ├── assignment-actions-metadata.xml   Four assignment FunctionImports
        └── two-step-reads-metadata.xml       System B TaggedItems + System A Records
```

---

## Handler patterns

Each handler file demonstrates a distinct implementation pattern. Pick the one
that matches your use case and adapt it.

| File | Pattern | When to use |
|---|---|---|
| `record-reads.js` | Basic `$filter` GET + `$expand` navigation | Straightforward entity reads |
| `record-writes.js` | POST body or query-param function import + CSRF | Any state-changing OData call |
| `guid-list-reads.js` | Fetch a batch of records by ID list in one request | You have a list of IDs (e.g. from a previous tool call) and want all the records at once — one request instead of one per ID |
| `assignment-actions.js` | Shared `recordFI()` helper + paired actions | Services with symmetric Assign / Unassign function imports |
| `two-step-reads.js` | Search in one place, fetch details from another | The data you want and the data you can search by live in different entities or services — find the keys first, then use them to pull the full records |

---

## OData metadata

`srv/metadata/` contains OData V2 EDMX files that describe the SAP RAP back-end
services each handler consumes.  They are reference documents, not runtime
files — they let you understand the service contract without opening the SAP
backend, and they can be imported directly into SAP Business Application Studio
(BAS) or Postman for testing.

| File | Namespace | What it describes |
|---|---|---|
| [`record-reads-metadata.xml`](srv/metadata/record-reads-metadata.xml) | `BLUEPRINT_RECORDS_SRV` | Read-only service: `Records` entity with `1:N` navigation to `Items` via `to_Items`; supports `$filter`, `$orderby`, `$search`, `$top` |
| [`record-writes-metadata.xml`](srv/metadata/record-writes-metadata.xml) | `BLUEPRINT_WRITE_SRV` | Draft-enabled write service: composite key `Id + IsActiveEntity`, `DraftAdministrativeData` entity, `SiblingEntity` nav; `FunctionImports`: `CreateRecord`, `SetStatus` |
| [`guid-list-reads-metadata.xml`](srv/metadata/guid-list-reads-metadata.xml) | `BLUEPRINT_RECORDS_SRV` | Same Records service as above but `Items` is `sap:addressable="true"` — required for top-level OR-filter queries (`RecordId eq guid'...' or ...`) |
| [`assignment-actions-metadata.xml`](srv/metadata/assignment-actions-metadata.xml) | `BLUEPRINT_ASSIGN_SRV` | Action-only service with four `POST` FunctionImports: `AssignOwner`, `UnassignOwner`, `AssignTag`, `UnassignTag` |
| [`two-step-reads-metadata.xml`](srv/metadata/two-step-reads-metadata.xml) | `BLUEPRINT_B_SRV` + `BLUEPRINT_SRV` | Two schemas in one file: System B `TaggedItems` (step 1 filter target) and System A `Records`+`Items` (step 2 hydration source) |

### Key SAP RAP OData V2 annotations used

| Annotation | Meaning |
|---|---|
| `sap:content-version="1"` | Standard RAP service versioning marker |
| `sap:semantics="uuid"` | Field holds a GUID — format as `guid'...'` in `$filter` |
| `sap:value-list="standard"` | Dropdown / value-help available for this code field |
| `sap:draft-enabled="true"` | Entity set supports RAP draft create / edit / activate |
| `sap:action-for` | Ties a `FunctionImport` to its target entity set |
| `IsActiveEntity` / `HasDraftEntity` | RAP draft pattern: always include `IsActiveEntity` in the POST params for actions on draft-enabled entities |

---

## Tools exposed (14 total)

### Basic reads — `record-reads.js`
| Tool | Description |
|---|---|
| `listRecords` | Filtered search with optional status, category, free-text search, top |
| `getRecord` | Single record by key |
| `listItems` | Child items via `to_Items` navigation property |
| `listRelatedEntities` | Entities from System B by parent key |

### Batch reads — `guid-list-reads.js`
| Tool | Description |
|---|---|
| `getRecordsByIds` | Comma-separated IDs → one OData OR-filter request |
| `getItemsByRecordIds` | Items for multiple records in a single request |

### Correlated multi-step reads — `two-step-reads.js`
| Tool | Description |
|---|---|
| `getRecordsByTag` | Tag lookup in System B → hydrate parent records from System A |
| `getItemsByOwner` | Open records by owner → open items per record |

### Writes — `record-writes.js`
| Tool | Description |
|---|---|
| `createRecord` | POST new entity; returns created record |
| `updateRecordStatus` | OData function import via POST with query-string params |

### Assignment actions — `assignment-actions.js`
| Tool | Description |
|---|---|
| `assignOwner` | Calls `AssignOwner` function import |
| `unassignOwner` | Calls `UnassignOwner` function import |
| `assignTag` | Calls `AssignTag` function import |
| `unassignTag` | Calls `UnassignTag` function import |

---

## Adapting to your project

### 1 — Point to your OData services

Open [srv/lib/http.js](srv/lib/http.js) and replace the two placeholder paths:

```js
const SYSTEM_A_SRV = '/sap/opu/odata/sap/YOUR_SERVICE_SRV'
const SYSTEM_B_SRV = '/sap/opu/odata/sap/YOUR_OTHER_SERVICE_SRV'
```

Add a constant and a factory for every additional service you need:

```js
const MY_NEW_SRV = '/sap/opu/odata/sap/MY_NEW_SRV'
const myNewHttp  = () => makeHttpClient(MY_NEW_SRV)
// export it at the bottom
module.exports = { ..., myNewHttp }
```

### 2 — Define your tools in the CDS file

[srv/main-service.cds](srv/main-service.cds) is the source of truth for the MCP
tool schema.

| CDS keyword | MCP behaviour |
|---|---|
| `function` | read-only tool — maps to OData GET |
| `action` | state-changing tool — maps to OData POST |

The `@mcp.instructions` annotation on `service BlueprintService` is the
system-prompt section Claude receives when it invokes any tool from this server.

`@Common.Label` and `@description` on each function/action become the tool name
and description in the MCP schema — write them for an AI reader, not a developer.

All tools return `String` — serialize with `json()` from `lib/http.js`.

### 3 — Implement a handler

Each `function`/`action` needs a JS handler registered in
[srv/main-service.js](srv/main-service.js):

```js
this.on('yourFunctionName', yourHandlerFunction)
```

Handlers receive a CDS request object; parameters live in `req.data`:

```js
// record-reads.js style — simple GET
async function myRead({ data: { param1, param2 } }) {
  const http = systemAHttp()
  const res  = await http.get('/YourEntity', {
    params: { '$filter': `Field eq '${esc(param1)}'`, '$top': 50 }
  }).catch(sapErr)
  return json(res.data?.d?.results ?? res.data, http.lastRequestUrl)
}

// record-writes.js style — POST with CSRF
async function myWrite({ data }) {
  const http  = systemAHttp()
  const token = await csrfToken(http)
  const res   = await http.post('/YourFunctionImport', null, {
    params:  { Param: `'${esc(data.param)}'` },
    headers: { 'x-csrf-token': token }
  }).catch(sapErr)
  return json(res.data?.d ?? res.data, http.lastRequestUrl)
}
```

---

## Credentials

Copy `.env.example` to `.env` and fill in at least `SAP_BASE_URL`.

The credential loader (`srv/credentials.js`) tries in this order:

| Priority | Source |
|---|---|
| 1 | `SAP_SSO2_COOKIE` — MYSAPSSO2 cookie (get it from browser DevTools → Application → Cookies after logging in) |
| 2 | `SAP_USER` + `SAP_PASSWORD` in `.env` |
| 3 | `SAP_USER` + `SAP_PASSWORD` plain env vars |

> **Session cookie** — if your system uses a named session cookie
> (e.g. `SAP_SESSIONID_XYZ_100`), set `SAP_SESSION_COOKIE_NAME` in `.env`
> alongside `SAP_SESSION_COOKIE`. Check DevTools for the exact name.

---

## Running

```bash
npm install
npm run dev      # hot-reload (cds watch)
npm start        # production (cds-serve)
```

The MCP server starts at `http://localhost:4000` by default.  
Change `cds.server.port` in `package.json` to use a different port.

---

## MCP client config

**Claude Desktop / Claude Code `settings.json`:**

```json
{
  "mcpServers": {
    "blueprint": {
      "type": "sse",
      "url": "http://localhost:4000/mcp"
    }
  }
}
```
