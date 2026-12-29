namespace rap.sim;

/**
 * Persisted "SAP backend" tables shared by all five simulated Fiori/OData V2
 * services. In a real system these would be the RAP behavior definition's
 * underlying CDS views / database tables — here every service's srv/*.cds
 * file just exposes a different slice (projection) of the same data.
 */

entity Records {
  key Id          : UUID;
      Name        : String(100);
      /** 'O' = Open, 'D' = In Process, 'C' = Closed */
      Status      : String(2)  default 'O';
      /** e.g. 'PRJ', 'INC', 'AUD' */
      Category    : String(10);
      /** User ID the record is assigned to. */
      Owner       : String(12);
      Description : String(255);
      CreatedAt   : Timestamp  @cds.on.insert: $now;
      CreatedBy   : String(12) @cds.on.insert: $user;
      ChangedAt   : Timestamp  @cds.on.insert: $now @cds.on.update: $now;
      ChangedBy   : String(12) @cds.on.insert: $user @cds.on.update: $user;

      items       : Association to many Items       on items.RecordId = $self.Id;
      tags        : Association to many TaggedItems on tags.RecordId  = $self.Id;
}

entity Items {
  key ItemId      : UUID;
      RecordId    : UUID;
      record      : Association to Records on record.Id = RecordId;
      Description : String(255);
      Quantity    : Decimal(13, 3);
      /** e.g. 'EA', 'KG', 'H' */
      Unit        : String(3);
      /** 'O' = Open, 'B' = Blocked, 'C' = Closed */
      ItemStatus  : String(2) default 'O';
}

/**
 * Tag assignments for records — modeled as its own entity (as in a second,
 * "System B" back-end) so the two-step-reads service can demonstrate a
 * correlated lookup: find tagged items here, then hydrate the parent
 * Records from the "System A" tables above.
 */
entity TaggedItems {
  key ItemId      : UUID;
      RecordId    : UUID;
      record      : Association to Records on record.Id = RecordId;
      Tag         : String(20);
      TaggedAt    : Timestamp @cds.on.insert: $now;
      TaggedBy    : String(12) @cds.on.insert: $user;
}

/** "System B" label/value pairs attached to a record via ParentKey. */
entity RelatedEntities {
  key EntityId  : UUID;
      ParentKey : UUID;
      Label     : String(60);
      Value     : String(255);
}
