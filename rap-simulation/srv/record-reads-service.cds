using { rap.sim as db } from '../db/schema';

/**
 * Simulates the metadata in srv/metadata/record-reads-metadata.xml
 * (namespace BLUEPRINT_RECORDS_SRV): read-only Records with 1:N navigation
 * to Items. Supports $filter, $orderby, $search and $top out of the box.
 */
@path: 'BLUEPRINT_RECORDS_SRV'
service RecordReadsService {

  @readonly
  @cds.search: { Name, Description }
  entity Records as projection on db.Records {
    Id, Name, Status, Category, Owner, Description, CreatedAt, CreatedBy, ChangedAt, ChangedBy,
    items as to_Items
  };

  @readonly
  entity Items as projection on db.Items {
    ItemId, RecordId, Description, Quantity, Unit, ItemStatus
  };
}
