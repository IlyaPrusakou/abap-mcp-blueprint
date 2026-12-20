'use strict'
const cds = require('@sap/cds')
const { listRecords, getRecord, listItems, listRelatedEntities } = require('./handlers/record-reads')
const { createRecord, updateRecordStatus }                       = require('./handlers/record-writes')
const { getRecordsByIds, getItemsByRecordIds }                   = require('./handlers/guid-list-reads')
const { assignOwner, unassignOwner, assignTag, unassignTag }     = require('./handlers/assignment-actions')
const { getRecordsByTag, getItemsByOwner }                       = require('./handlers/two-step-reads')

module.exports = class BlueprintService extends cds.ApplicationService {
  async init() {
    // record-reads.js
    this.on('listRecords',         listRecords)
    this.on('getRecord',           getRecord)
    this.on('listItems',           listItems)
    this.on('listRelatedEntities', listRelatedEntities)

    // guid-list-reads.js
    this.on('getRecordsByIds',     getRecordsByIds)
    this.on('getItemsByRecordIds', getItemsByRecordIds)

    // two-step-reads.js
    this.on('getRecordsByTag',     getRecordsByTag)
    this.on('getItemsByOwner',     getItemsByOwner)

    // record-writes.js
    this.on('createRecord',        createRecord)
    this.on('updateRecordStatus',  updateRecordStatus)

    // assignment-actions.js
    this.on('assignOwner',         assignOwner)
    this.on('unassignOwner',       unassignOwner)
    this.on('assignTag',           assignTag)
    this.on('unassignTag',         unassignTag)

    await super.init()
  }
}
