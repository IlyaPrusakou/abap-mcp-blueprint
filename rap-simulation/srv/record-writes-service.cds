using { rap.sim as db } from '../db/schema';

/**
 * Simulates the metadata in srv/metadata/record-writes-metadata.xml: a
 * writable Records entity (plain OData V4 create/update) plus two custom
 * actions — `createRecord` / `setStatus` — mirroring the call pattern used
 * by srv/handlers/record-writes.js in the mcp-blueprint project.
 */
@path: 'BLUEPRINT_WRITE_SRV'
service RecordWritesService {

  entity Records as projection on db.Records {
    Id, Name, Status, Category, Owner, CreatedAt, ChangedAt
  };

  @title: 'Create Record'
  action createRecord(
    name     : String(100),
    category : String(10)
  ) returns Records;

  @title: 'Update Record Status'
  action setStatus(
    id     : UUID,
    status : String(2)
  ) returns Records;
}

