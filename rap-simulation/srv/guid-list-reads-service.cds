using { rap.sim as db } from '../db/schema';

/**
 * Simulates the metadata in srv/metadata/guid-list-reads-metadata.xml.
 * Same underlying data as RecordReadsService, but shaped for the
 * "batch read by ID list" pattern: Records has no navigation property and
 * both Records and Items are addressable top-level entity sets so a client
 * can OR-filter ("Id eq guid'...' or Id eq guid'...'") directly on Items too.
 *
 * NOTE: the original metadata reuses the BLUEPRINT_RECORDS_SRV namespace for
 * this variant; it is renamed to BLUEPRINT_RECORDS_LIST_SRV here so both
 * services can run side by side in this simulation.
 */
@path: 'BLUEPRINT_RECORDS_LIST_SRV'
service GuidListReadsService {

  @readonly
  entity Records as projection on db.Records {
    Id, Name, Status, Category, Description, CreatedAt, ChangedAt
  };

  @readonly
  entity Items as projection on db.Items {
    ItemId, RecordId, Description, Quantity, Unit, ItemStatus
  };
}
