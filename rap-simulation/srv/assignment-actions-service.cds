using { rap.sim as db } from '../db/schema';

/**
 * Simulates the metadata in srv/metadata/assignment-actions-metadata.xml:
 * a read-only Records view plus four paired assign/unassign actions. Shares
 * the same active Records table as RecordWritesService.
 */
@path: 'BLUEPRINT_ASSIGN_SRV'
service AssignmentActionsService {

  @readonly
  entity Records as projection on db.Records {
    Id, Name, Status, Owner, ChangedAt, ChangedBy
  };

  @title: 'Assign Owner'
  action assignOwner(
    Id    : UUID,
    Owner : String(12)
  ) returns Records;

  @title: 'Unassign Owner'
  action unassignOwner(
    Id : UUID
  ) returns Records;

  @title: 'Assign Tag'
  action assignTag(
    Id  : UUID,
    Tag : String(20)
  ) returns Records;

  @title: 'Unassign Tag'
  action unassignTag(
    Id : UUID
  ) returns Records;
}

