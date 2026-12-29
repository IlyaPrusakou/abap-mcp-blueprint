using { rap.sim as db } from '../db/schema';

/**
 * Simulates the metadata in srv/metadata/two-step-reads-metadata.xml, which
 * itself bundles two schemas in one EDMX file — reproduced here as two
 * separate read-only OData services so a client can genuinely perform the
 * two-step lookup: find TaggedItems in System B, then fetch the matching
 * Records/Items from System A.
 */

// ── System B ────────────────────────────────────────────────────────────
@path: 'BLUEPRINT_B_SRV'
service TwoStepSystemBService {

  @readonly
  entity TaggedItems as projection on db.TaggedItems {
    ItemId, RecordId, Tag, TaggedAt, TaggedBy
  };

  @readonly
  entity RelatedEntities as projection on db.RelatedEntities;
}

// ── System A ────────────────────────────────────────────────────────────
@path: 'BLUEPRINT_SRV'
service TwoStepSystemAService {

  @readonly
  entity Records as projection on db.Records {
    Id, Name, Status, Category, Owner,
    items as to_Items
  };

  @readonly
  entity Items as projection on db.Items {
    ItemId, RecordId, Description, Quantity, Unit, ItemStatus
  };
}
