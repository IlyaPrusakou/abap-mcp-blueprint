# MCP Endpoint curl Test Reference

Two servers, two base URLs:

| Server | Port | Purpose |
|--------|------|---------|
| **mcp-blueprint** | `4000` | MCP server — 14 AI-callable tools, endpoint: `/mcp/blueprint` |
| **rap-simulation** | `4005` | SAP OData V4 backend simulator |

---

## Seed Data (from `rap-simulation/db/data/`)

Use these real IDs in every curl example below.

### Records

| Id | Name | Status | Category | Owner |
|----|------|--------|----------|-------|
| `a86afeef-6a25-428c-b603-7ba567331842` | Server Migration Phase 1 | O | PRJ | JDOE |
| `5c246a69-59fd-4cd7-9e75-ddddd6422e0f` | Password Reset Portal | D | INC | ASMITH |
| `6570d6cf-6135-4a45-a94f-85d5aec40053` | Quarterly Compliance Audit | C | AUD | MLEE |
| `ea936eca-0345-46a8-9a39-9d3b113b178c` | Network Firewall Upgrade | O | INC | JDOE |
| `18613d44-1f87-49ca-839c-c255f4ce4cef` | Customer Portal Redesign | D | PRJ | ASMITH |
| `d83e8142-c08d-4c88-9771-655aba1d117e` | Legacy Data Archival | C | PRJ | MLEE |

### Items

| ItemId | RecordId | Description | ItemStatus |
|--------|----------|-------------|------------|
| `60cb7b87-e2a0-4282-9866-b5547eb5b4f6` | a86afeef… | Provision new rack servers | O |
| `990c3632-2ff2-4666-8ca2-a9490611b9a7` | a86afeef… | Decommission old hardware | B |
| `7ea14a3a-05f9-40f5-8d81-9fa9c144bc7b` | 5c246a69… | Design reset workflow | O |
| `1cfe4ed6-9caa-4330-be1f-c7620d74a472` | ea936eca… | Schedule maintenance window | O |

### TaggedItems

| ItemId | RecordId | Tag |
|--------|----------|-----|
| `49b936fb-a925-49a1-b486-839786518d16` | a86afeef… | URGENT |
| `d66bc6eb-479e-4c5e-a761-2dd1f7d64f50` | 5c246a69… | REVIEW |
| `f47454f8-8411-4512-a7e6-cac56d76bfe7` | 18613d44… | VIP |
| `744566e8-1a4f-43e0-975f-4738dd7f16f3` | ea936eca… | URGENT |

### RelatedEntities

| EntityId | ParentKey (Record) | Label | Value |
|----------|--------------------|-------|-------|
| `0b8f2c1a-3d4e-4f60-8a71-1c2d3e4f5a01` | a86afeef… | CostCenter | CC-4100 |
| `0b8f2c1a-3d4e-4f60-8a71-1c2d3e4f5a02` | a86afeef… | Vendor | Contoso Hardware |
| `0b8f2c1a-3d4e-4f60-8a71-1c2d3e4f5a03` | 5c246a69… | Priority | High |
| `0b8f2c1a-3d4e-4f60-8a71-1c2d3e4f5a05` | ea936eca… | MaintenanceWindow | Sunday 02:00–04:00 |

---

## MCP Blueprint — `http://localhost:4000`

The MCP endpoint is **`POST http://localhost:4000/mcp/blueprint`**.  
CAP's `@cap-js/mcp` registers the `mcp` protocol at `/mcp`; the service path appended is derived from the service name: `BlueprintService` → strips `Service` → lowercase → `blueprint`.  
All tool calls are JSON-RPC 2.0 POSTs to that one URL; the tool name is in `params.name`.  
`functions` are read-only (GET-equivalent); `actions` are state-changing (POST-equivalent).

---

### 0. MCP Protocol — Discover All Tools

```bash
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/list"
  }'
```

---

### 1. listRecords — List Records (filtered search)

**Handler:** `srv/handlers/record-reads.js`  
**Backend:** `GET /odata/v4/BLUEPRINT_RECORDS_SRV/Records`

```bash
# No filters — returns first 50 records sorted by name
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/call",
    "params": {
      "name": "listRecords",
      "arguments": {}
    }
  }'
```

```bash
# Filter: status = Open
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 3,
    "method": "tools/call",
    "params": {
      "name": "listRecords",
      "arguments": {
        "status": "O"
      }
    }
  }'
```

```bash
# Filter: category PRJ, status In Progress, top 5, free-text search
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 4,
    "method": "tools/call",
    "params": {
      "name": "listRecords",
      "arguments": {
        "status": "D",
        "category": "PRJ",
        "top": 5,
        "search": "portal"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `status` | String(2) | No | `"O"` Open, `"D"` In Progress, `"C"` Closed |
| `category` | String(10) | No | e.g. `"PRJ"`, `"INC"`, `"AUD"` |
| `top` | Integer | No | Max records; default 50 |
| `search` | String | No | Free-text `$search` forwarded to OData |

---

### 2. getRecord — Get Single Record by ID

**Handler:** `srv/handlers/record-reads.js`  
**Backend:** `GET /odata/v4/BLUEPRINT_RECORDS_SRV/Records(<guid>)`

```bash
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 5,
    "method": "tools/call",
    "params": {
      "name": "getRecord",
      "arguments": {
        "id": "a86afeef-6a25-428c-b603-7ba567331842"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `id` | String(36) | Yes | Record GUID |

---

### 3. listItems — List Items of a Record (navigation property)

**Handler:** `srv/handlers/record-reads.js`  
**Backend:** `GET /odata/v4/BLUEPRINT_RECORDS_SRV/Records(<guid>)/to_Items`

```bash
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 6,
    "method": "tools/call",
    "params": {
      "name": "listItems",
      "arguments": {
        "recordId": "a86afeef-6a25-428c-b603-7ba567331842"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `recordId` | String(36) | Yes | GUID of the parent Record; returns up to 250 items |

---

### 4. listRelatedEntities — List Related Entities from System B

**Handler:** `srv/handlers/record-reads.js`  
**Backend:** `GET /odata/v4/BLUEPRINT_B_SRV/RelatedEntities` with `$filter=ParentKey eq <guid>`

```bash
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 7,
    "method": "tools/call",
    "params": {
      "name": "listRelatedEntities",
      "arguments": {
        "key": "a86afeef-6a25-428c-b603-7ba567331842"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `key` | String(36) | Yes | Parent GUID; returns up to 500 related entities from System B |

---

### 5. getRecordsByIds — Batch Fetch Records by ID List

**Handler:** `srv/handlers/guid-list-reads.js`  
**Backend:** `GET /odata/v4/BLUEPRINT_RECORDS_LIST_SRV/Records` with OR-filter on `Id`

```bash
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 8,
    "method": "tools/call",
    "params": {
      "name": "getRecordsByIds",
      "arguments": {
        "ids": "a86afeef-6a25-428c-b603-7ba567331842,ea936eca-0345-46a8-9a39-9d3b113b178c"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `ids` | String | Yes | Comma-separated GUIDs; at least one required; returns up to 500 |

---

### 6. getItemsByRecordIds — Batch Fetch Items for Multiple Records

**Handler:** `srv/handlers/guid-list-reads.js`  
**Backend:** `GET /odata/v4/BLUEPRINT_RECORDS_LIST_SRV/Items` with OR-filter on `RecordId`

```bash
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 9,
    "method": "tools/call",
    "params": {
      "name": "getItemsByRecordIds",
      "arguments": {
        "recordIds": "a86afeef-6a25-428c-b603-7ba567331842,5c246a69-59fd-4cd7-9e75-ddddd6422e0f"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `recordIds` | String | Yes | Comma-separated record GUIDs; returns up to 500 items |

---

### 7. getRecordsByTag — Two-Step: Tag → Records

**Handler:** `srv/handlers/two-step-reads.js`  
**Step 1:** `GET /odata/v4/BLUEPRINT_B_SRV/TaggedItems` filtered by `Tag`  
**Step 2:** `GET /odata/v4/BLUEPRINT_SRV/Records(...)` per unique RecordId  
**Returns:** `{ items, records }`

```bash
# Tag URGENT has 2 records: a86afeef… and ea936eca…
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 10,
    "method": "tools/call",
    "params": {
      "name": "getRecordsByTag",
      "arguments": {
        "tag": "URGENT"
      }
    }
  }'
```

```bash
# Tag REVIEW — returns 1 record: 5c246a69… (Password Reset Portal)
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 11,
    "method": "tools/call",
    "params": {
      "name": "getRecordsByTag",
      "arguments": {
        "tag": "REVIEW"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `tag` | String(20) | Yes | Seed tags: `"URGENT"`, `"REVIEW"`, `"VIP"` |

---

### 8. getItemsByOwner — Two-Step: Owner → Open Items

**Handler:** `srv/handlers/two-step-reads.js`  
**Step 1:** `GET /odata/v4/BLUEPRINT_SRV/Records` filtered by `Owner` and status O/D  
**Step 2:** `GET /odata/v4/BLUEPRINT_SRV/Records(...)/to_Items` for open/blocked items  
**Returns:** `{ records, items }`

```bash
# JDOE owns: Server Migration (O) + Network Firewall (O)
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 12,
    "method": "tools/call",
    "params": {
      "name": "getItemsByOwner",
      "arguments": {
        "owner": "JDOE"
      }
    }
  }'
```

```bash
# ASMITH owns: Password Reset Portal (D) + Customer Portal Redesign (D)
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 13,
    "method": "tools/call",
    "params": {
      "name": "getItemsByOwner",
      "arguments": {
        "owner": "ASMITH"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `owner` | String(12) | Yes | User ID matching `Owner` field; seed users: `"JDOE"`, `"ASMITH"`, `"MLEE"` |

---

### 9. createRecord — Create New Record (action / write)

**Handler:** `srv/handlers/record-writes.js`  
**Backend:** `POST /odata/v4/BLUEPRINT_WRITE_SRV/createRecord` with CSRF token  
**Returns:** created Record entity

```bash
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 14,
    "method": "tools/call",
    "params": {
      "name": "createRecord",
      "arguments": {
        "name": "My Test Record",
        "category": "PRJ"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `name` | String(100) | Yes | Name of the new record |
| `category` | String(10) | Yes | e.g. `"PRJ"`, `"INC"`, `"AUD"` |

---

### 10. updateRecordStatus — Update Record Status (action / write)

**Handler:** `srv/handlers/record-writes.js`  
**Backend:** `POST /odata/v4/BLUEPRINT_WRITE_SRV/setStatus` with CSRF token  
**Returns:** updated Record entity

```bash
# Set Server Migration Phase 1 to Closed
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 15,
    "method": "tools/call",
    "params": {
      "name": "updateRecordStatus",
      "arguments": {
        "id": "a86afeef-6a25-428c-b603-7ba567331842",
        "status": "C"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `id` | String(36) | Yes | Record GUID |
| `status` | String(2) | Yes | `"O"` Open, `"D"` In Progress, `"C"` Closed |

---

### 11. assignOwner — Assign Owner to Record (action / write)

**Handler:** `srv/handlers/assignment-actions.js`  
**Backend:** `POST /odata/v4/BLUEPRINT_ASSIGN_SRV/assignOwner` with CSRF token

```bash
# Assign Network Firewall Upgrade to MLEE
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 16,
    "method": "tools/call",
    "params": {
      "name": "assignOwner",
      "arguments": {
        "recordId": "ea936eca-0345-46a8-9a39-9d3b113b178c",
        "owner": "MLEE"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `recordId` | String(36) | Yes | Record GUID |
| `owner` | String(12) | Yes | User ID of the new owner |

---

### 12. unassignOwner — Remove Owner from Record (action / write)

**Handler:** `srv/handlers/assignment-actions.js`  
**Backend:** `POST /odata/v4/BLUEPRINT_ASSIGN_SRV/unassignOwner` with CSRF token

```bash
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 17,
    "method": "tools/call",
    "params": {
      "name": "unassignOwner",
      "arguments": {
        "recordId": "ea936eca-0345-46a8-9a39-9d3b113b178c"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `recordId` | String(36) | Yes | Record GUID |

---

### 13. assignTag — Assign Tag to Record (action / write)

**Handler:** `srv/handlers/assignment-actions.js`  
**Backend:** `POST /odata/v4/BLUEPRINT_ASSIGN_SRV/assignTag` with CSRF token

```bash
# Tag Server Migration as REVIEW
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 18,
    "method": "tools/call",
    "params": {
      "name": "assignTag",
      "arguments": {
        "recordId": "a86afeef-6a25-428c-b603-7ba567331842",
        "tag": "REVIEW"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `recordId` | String(36) | Yes | Record GUID |
| `tag` | String(20) | Yes | Tag value to attach |

---

### 14. unassignTag — Remove Tag from Record (action / write)

**Handler:** `srv/handlers/assignment-actions.js`  
**Backend:** `POST /odata/v4/BLUEPRINT_ASSIGN_SRV/unassignTag` with CSRF token

```bash
curl -s -X POST http://localhost:4000/mcp/blueprint \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 19,
    "method": "tools/call",
    "params": {
      "name": "unassignTag",
      "arguments": {
        "recordId": "a86afeef-6a25-428c-b603-7ba567331842"
      }
    }
  }'
```

**Parameters:**

| Name | Type | Required | Notes |
|------|------|----------|-------|
| `recordId` | String(36) | Yes | Record GUID |

---

## RAP Simulation — `http://localhost:4005`

Five OData V4 services. All paths are under `/odata/v4/`.  
These are the **backends** that mcp-blueprint calls internally — test them directly to verify data or debug OData calls.  
No authentication required (dummy mode).

---

### Service 1: RecordReadsService — `/odata/v4/BLUEPRINT_RECORDS_SRV`

```bash
# Service metadata
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_RECORDS_SRV/$metadata"

# All records
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_RECORDS_SRV/Records"

# Filter by Status Open, ordered by Name, top 5
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_RECORDS_SRV/Records?\$filter=Status%20eq%20'O'&\$orderby=Name&\$top=5"

# Filter by Category
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_RECORDS_SRV/Records?\$filter=Category%20eq%20'PRJ'"

# Single record by key
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_RECORDS_SRV/Records(a86afeef-6a25-428c-b603-7ba567331842)"

# Navigate to child Items via to_Items
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_RECORDS_SRV/Records(a86afeef-6a25-428c-b603-7ba567331842)/to_Items"

# Full-text search (OData $search)
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_RECORDS_SRV/Records?\$search=portal"
```

---

### Service 2: GuidListReadsService — `/odata/v4/BLUEPRINT_RECORDS_LIST_SRV`

> Same data as Service 1 but `Items` is addressable at top level — required for OR-filter batch queries.

```bash
# Service metadata
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_RECORDS_LIST_SRV/$metadata"

# Batch fetch Records by OR-filter on Id
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_RECORDS_LIST_SRV/Records?\$filter=Id%20eq%20a86afeef-6a25-428c-b603-7ba567331842%20or%20Id%20eq%20ea936eca-0345-46a8-9a39-9d3b113b178c"

# Batch fetch Items by OR-filter on RecordId
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_RECORDS_LIST_SRV/Items?\$filter=RecordId%20eq%20a86afeef-6a25-428c-b603-7ba567331842%20or%20RecordId%20eq%205c246a69-59fd-4cd7-9e75-ddddd6422e0f"
```

---

### Service 3: RecordWritesService — `/odata/v4/BLUEPRINT_WRITE_SRV`

```bash
# Service metadata
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_WRITE_SRV/$metadata"

# List all records
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_WRITE_SRV/Records"

# Create record via OData POST
curl -s -X POST "http://localhost:4005/odata/v4/BLUEPRINT_WRITE_SRV/Records" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"Name": "Direct POST Record", "Category": "INC"}'

# Call createRecord action
curl -s -X POST "http://localhost:4005/odata/v4/BLUEPRINT_WRITE_SRV/createRecord" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"name": "Action Created Record", "category": "PRJ"}'

# Call setStatus action — set Server Migration to Closed
curl -s -X POST "http://localhost:4005/odata/v4/BLUEPRINT_WRITE_SRV/setStatus" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"id": "a86afeef-6a25-428c-b603-7ba567331842", "status": "C"}'

# Update record via PATCH
curl -s -X PATCH "http://localhost:4005/odata/v4/BLUEPRINT_WRITE_SRV/Records(a86afeef-6a25-428c-b603-7ba567331842)" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"Status": "D", "Owner": "MLEE"}'

# Delete record
curl -s -X DELETE "http://localhost:4005/odata/v4/BLUEPRINT_WRITE_SRV/Records(a86afeef-6a25-428c-b603-7ba567331842)"
```

---

### Service 4: TwoStepSystemBService — `/odata/v4/BLUEPRINT_B_SRV`

```bash
# Service metadata
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_B_SRV/$metadata"

# All tagged items
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_B_SRV/TaggedItems"

# Filter TaggedItems by Tag URGENT
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_B_SRV/TaggedItems?\$filter=Tag%20eq%20'URGENT'"

# Filter TaggedItems by Tag REVIEW
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_B_SRV/TaggedItems?\$filter=Tag%20eq%20'REVIEW'"

# All related entities
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_B_SRV/RelatedEntities"

# Filter RelatedEntities by ParentKey (Server Migration)
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_B_SRV/RelatedEntities?\$filter=ParentKey%20eq%20a86afeef-6a25-428c-b603-7ba567331842"
```

---

### Service 5: TwoStepSystemAService — `/odata/v4/BLUEPRINT_SRV`

```bash
# Service metadata
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_SRV/$metadata"

# Records owned by JDOE with open/in-progress status (matches getItemsByOwner step 1)
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_SRV/Records?\$filter=Owner%20eq%20'JDOE'%20and%20(Status%20eq%20'O'%20or%20Status%20eq%20'D')"

# Navigate to open items for a record (matches getItemsByOwner step 2)
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_SRV/Records(a86afeef-6a25-428c-b603-7ba567331842)/to_Items?\$filter=(ItemStatus%20eq%20'O'%20or%20ItemStatus%20eq%20'B')"
```

---

### Service 6: AssignmentActionsService — `/odata/v4/BLUEPRINT_ASSIGN_SRV`

```bash
# Service metadata
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_ASSIGN_SRV/$metadata"

# List all records (read-only view)
curl -s "http://localhost:4005/odata/v4/BLUEPRINT_ASSIGN_SRV/Records"

# assignOwner — assign Network Firewall to MLEE
curl -s -X POST "http://localhost:4005/odata/v4/BLUEPRINT_ASSIGN_SRV/assignOwner" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"Id": "ea936eca-0345-46a8-9a39-9d3b113b178c", "Owner": "MLEE"}'

# unassignOwner
curl -s -X POST "http://localhost:4005/odata/v4/BLUEPRINT_ASSIGN_SRV/unassignOwner" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"Id": "ea936eca-0345-46a8-9a39-9d3b113b178c"}'

# assignTag — tag Server Migration as VIP
curl -s -X POST "http://localhost:4005/odata/v4/BLUEPRINT_ASSIGN_SRV/assignTag" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"Id": "a86afeef-6a25-428c-b603-7ba567331842", "Tag": "VIP"}'

# unassignTag
curl -s -X POST "http://localhost:4005/odata/v4/BLUEPRINT_ASSIGN_SRV/unassignTag" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"Id": "a86afeef-6a25-428c-b603-7ba567331842"}'
```

---

## Quick Reference

### MCP Blueprint — all 14 tools

| # | Tool | Type | Key Parameters |
|---|------|------|----------------|
| 1 | `listRecords` | function | `status?`, `category?`, `top?`, `search?` |
| 2 | `getRecord` | function | `id` (GUID) |
| 3 | `listItems` | function | `recordId` (GUID) |
| 4 | `listRelatedEntities` | function | `key` (GUID) |
| 5 | `getRecordsByIds` | function | `ids` (comma-separated GUIDs) |
| 6 | `getItemsByRecordIds` | function | `recordIds` (comma-separated GUIDs) |
| 7 | `getRecordsByTag` | function | `tag` |
| 8 | `getItemsByOwner` | function | `owner` |
| 9 | `createRecord` | action | `name`, `category` |
| 10 | `updateRecordStatus` | action | `id` (GUID), `status` |
| 11 | `assignOwner` | action | `recordId` (GUID), `owner` |
| 12 | `unassignOwner` | action | `recordId` (GUID) |
| 13 | `assignTag` | action | `recordId` (GUID), `tag` |
| 14 | `unassignTag` | action | `recordId` (GUID) |

### RAP Simulation — 6 OData V4 services

| Service path | Key entities / actions |
|--------------|------------------------|
| `/odata/v4/BLUEPRINT_RECORDS_SRV` | `Records` (read), `Items` via `to_Items` nav |
| `/odata/v4/BLUEPRINT_RECORDS_LIST_SRV` | `Records`, `Items` (top-level, for OR-filter) |
| `/odata/v4/BLUEPRINT_WRITE_SRV` | `Records` (CRUD), actions: `createRecord`, `setStatus` |
| `/odata/v4/BLUEPRINT_B_SRV` | `TaggedItems`, `RelatedEntities` (read) |
| `/odata/v4/BLUEPRINT_SRV` | `Records`, `Items` via `to_Items` nav (read) |
| `/odata/v4/BLUEPRINT_ASSIGN_SRV` | `Records` (read), actions: `assignOwner`, `unassignOwner`, `assignTag`, `unassignTag` |

### Status / code reference

| Field | Code | Meaning |
|-------|------|---------|
| Record Status | `O` | Open |
| Record Status | `D` | In Progress |
| Record Status | `C` | Closed |
| ItemStatus | `O` | Open |
| ItemStatus | `B` | Blocked |
| ItemStatus | `C` | Closed |
| Category | `PRJ` | Project |
| Category | `INC` | Incident |
| Category | `AUD` | Audit |

---

## Notes

- **MCP SSE transport**: the CAP MCP plugin runs SSE by default. Add `-N` to curl to stream events, or pipe to `| grep data:` to see the response line.
- **CSRF tokens**: mcp-blueprint handles CSRF fetch+retry internally for all write calls. The rap-simulation CAP server does not enforce CSRF.
- **GUIDs in OData V4** (rap-simulation): pass as plain UUID without any `guid'...'` wrapper.
- **GUIDs in OData V2** (real SAP backend): mcp-blueprint's `lib/guid.js` wraps them in `guid'...'` automatically.
- **Seed owners**: `JDOE` (2 open records), `ASMITH` (2 in-progress records), `MLEE` (2 closed records). `getItemsByOwner` only returns O/D records so MLEE returns empty.
