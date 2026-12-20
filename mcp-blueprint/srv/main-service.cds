/**
 * Proxies two SAP OData V2 back-ends as MCP tools.
 * System A holds records and their items; System B holds tagged items and related entities.
 * Every tool returns a JSON string that includes _requestUrl, the OData URL that was called.
 */
@mcp
@mcp.instructions: 'Blueprint MCP Service — two back-end sections in one service.\n\n## SYSTEM A (YOUR_SERVICE_SRV)\nManage records in System A.\n\n### Basic reads\n- listRecords(status, category, top, search) — search/filter records with optional filters.\n- getRecord(id) — read a single record by its key.\n- listItems(recordId) — navigate the to_Items association for one record.\n\n### Batch reads by ID list\n- getRecordsByIds(ids) — fetch multiple records in one call; `ids` is a comma-separated list of IDs.\n- getItemsByRecordIds(recordIds) — fetch items for multiple records; `recordIds` is comma-separated.\n\n### Correlated multi-step reads\n- getRecordsByTag(tag) — find tagged items in System B, then hydrate their parent records from System A.\n- getItemsByOwner(owner) — find records owned by a person, then return their open items.\n\n### Writes\n- createRecord(name, category) — create a new record. Returns the created entity.\n- updateRecordStatus(id, status) — change the status of an existing record via OData function import.\n\n### Assignment actions (paired assign / unassign)\n- assignOwner(recordId, owner) / unassignOwner(recordId)\n- assignTag(recordId, tag) / unassignTag(recordId)\n\n## SYSTEM B (YOUR_OTHER_SERVICE_SRV)\n- listRelatedEntities(key) — read entities from the second back-end service by key.'

service BlueprintService {

  /**
   * A record in System A. Child items are read with listItems or getItemsByRecordIds.
   */
  @readonly
  entity Records {
    key Id          : String(36);
        Name        : String(100);
        Status      : String(2);
        Category    : String(10);
        Owner       : String(12);
        Description : String(255);
        CreatedAt   : DateTime;
        CreatedBy   : String(12);
        ChangedAt   : DateTime;
        ChangedBy   : String(12);
  }

  // ── record-reads.js ──────────────────────────────────────────────────────

  /**
   * Returns records sorted by name.
   * Use getRecord when the ID is already known.
   */
  @title: 'List Records'
  @description: 'Searches records in System A with optional filters. Returns up to `top` entries (default 50).'
  function listRecords(
    /** Status code to filter by, e.g. ' ' (open) or 'D' (in progress). Omit for all statuses. */
    status   : String(2),
    /** Category code to filter by. Omit for all categories. */
    category : String(10),
    /** Maximum number of records to return. Defaults to 50. */
    top      : Integer,
    /** Free-text search term; the back-end decides which fields it matches. */
    search   : String
  ) returns String;

  /**
   * Returns one record with its basic fields, without child items.
   * Use listItems to read the items of the record.
   */
  @title: 'Get Record'
  @description: 'Reads a single record by its unique identifier.'
  function getRecord(
    /** ID of the record (GUID). */
    id : String(36)
  ) returns String;

  /**
   * Returns up to 250 items of one record.
   * For several records at once use getItemsByRecordIds.
   */
  @title: 'List Items for Record'
  @description: 'Navigates the to_Items association and returns child items for one record.'
  function listItems(
    /** ID of the record whose items are read (GUID). */
    recordId : String(36)
  ) returns String;

  /**
   * Reads from System B, not System A. Returns up to 500 related entities of one parent key.
   */
  @title: 'List Related Entities'
  @description: 'Reads entities from the second back-end service (System B) by key.'
  function listRelatedEntities(
    /** Key of the parent whose related entities are read. */
    key : String(36)
  ) returns String;

  // ── guid-list-reads.js ───────────────────────────────────────────────────

  /**
   * Batch read: use this instead of calling getRecord once per ID. Returns at most 500 records.
   */
  @title: 'Get Records by ID List'
  @description: 'Returns all records whose Id matches any value in `ids` (comma-separated). One OData request regardless of list length.'
  function getRecordsByIds(
    /** Comma-separated record IDs, e.g. "ID1,ID2,ID3". An empty list is an error. */
    ids : String
  ) returns String;

  /**
   * Batch read: use this instead of calling listItems once per record. Returns at most 500 items.
   */
  @title: 'Get Items by Record ID List'
  @description: 'Returns items whose RecordId matches any value in `recordIds` (comma-separated). More efficient than calling listItems per record.'
  function getItemsByRecordIds(
    /** Comma-separated record IDs, e.g. "ID1,ID2,ID3". An empty list is an error. */
    recordIds : String
  ) returns String;

  // ── two-step-reads.js ────────────────────────────────────────────────────

  /**
   * Result shape: { items, records }. Looks at up to 200 tagged items; the parent records
   * are then fetched one by one, so a tag with many records is slow.
   */
  @title: 'Get Records by Tag'
  @description: 'Two-step: (1) find tagged items in System B, (2) fetch parent records from System A. Returns { items, records }.'
  function getRecordsByTag(
    /** Tag value to search for in System B. */
    tag : String(20)
  ) returns String;

  /**
   * Result shape: { records, items }. Only records that are open (' ') or in progress ('D')
   * are considered, and only their open items are returned.
   */
  @title: 'Get Items by Owner'
  @description: 'Two-step: (1) find open/in-process records owned by a person, (2) navigate to their open items. Returns { records, items }.'
  function getItemsByOwner(
    /** ID of the owner, as stored in the Owner field of a record. */
    owner : String(12)
  ) returns String;

  // ── record-writes.js ─────────────────────────────────────────────────────

  /**
   * Changes data in System A. Returns the created record.
   */
  @title: 'Create Record'
  @description: 'Creates a new record in System A. Returns the created entity.'
  action createRecord(
    /** Name of the new record. */
    name     : String(100),
    /** Category code of the new record. */
    category : String(10)
  ) returns String;

  /**
   * Changes data in System A by calling the SetStatus function import.
   */
  @title: 'Update Record Status'
  @description: 'Calls the SetStatus OData function import to change a record status.'
  action updateRecordStatus(
    /** ID of the record to change (GUID). */
    id     : String(36),
    /** New status code, e.g. 'D' (in progress) or 'C' (closed). */
    status : String(2)
  ) returns String;

  // ── assignment-actions.js ────────────────────────────────────────────────

  /**
   * Changes data in System A. Sets the owner of a record; the counterpart is unassignOwner.
   */
  @title: 'Assign Owner'
  action assignOwner(
    /** ID of the record to change (GUID). */
    recordId : String(36),
    /** ID of the new owner. */
    owner    : String(12)
  ) returns String;

  /**
   * Changes data in System A. Clears the owner of a record; the counterpart is assignOwner.
   */
  @title: 'Unassign Owner'
  action unassignOwner(
    /** ID of the record to change (GUID). */
    recordId : String(36)
  ) returns String;

  /**
   * Changes data in System A. Attaches a tag to a record; the counterpart is unassignTag.
   */
  @title: 'Assign Tag'
  action assignTag(
    /** ID of the record to change (GUID). */
    recordId : String(36),
    /** Tag value to attach. */
    tag      : String(20)
  ) returns String;

  /**
   * Changes data in System A. Removes the current tag of a record; the counterpart is assignTag.
   */
  @title: 'Unassign Tag'
  action unassignTag(
    /** ID of the record to change (GUID). */
    recordId : String(36)
  ) returns String;

}

annotate BlueprintService.Records with {
  Id          /** Unique ID of the record (GUID). */;
  Name        /** Short name of the record. */;
  Status      /** Status code, e.g. ' ' = open, 'D' = in progress, 'C' = closed. */;
  Category    /** Category code of the record. */;
  Owner       /** ID of the person the record is assigned to. Set with assignOwner. */;
  Description /** Free-text description of the record. */;
  CreatedAt   /** Date and time the record was created. */;
  CreatedBy   /** ID of the user who created the record. */;
  ChangedAt   /** Date and time the record was last changed. */;
  ChangedBy   /** ID of the user who last changed the record. */;
}
