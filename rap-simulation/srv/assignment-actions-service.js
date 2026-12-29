'use strict'
const cds = require('@sap/cds')
const { randomUUID } = require('crypto')

const DB_RECORDS      = 'rap.sim.Records'
const DB_TAGGED_ITEMS = 'rap.sim.TaggedItems'

module.exports = class AssignmentActionsService extends cds.ApplicationService {
  async init() {
    this.on('assignOwner', async req => {
      const { Id, Owner } = req.data
      const existing = await SELECT.one.from(DB_RECORDS).where({ Id })
      if (!existing) return req.error(404, `Record ${Id} not found`)

      await UPDATE(DB_RECORDS).set({ Owner }).where({ Id })
      return SELECT.one.from(DB_RECORDS).where({ Id })
    })

    this.on('unassignOwner', async req => {
      const { Id } = req.data
      const existing = await SELECT.one.from(DB_RECORDS).where({ Id })
      if (!existing) return req.error(404, `Record ${Id} not found`)

      await UPDATE(DB_RECORDS).set({ Owner: null }).where({ Id })
      return SELECT.one.from(DB_RECORDS).where({ Id })
    })

    this.on('assignTag', async req => {
      const { Id, Tag } = req.data
      const existing = await SELECT.one.from(DB_RECORDS).where({ Id })
      if (!existing) return req.error(404, `Record ${Id} not found`)

      // One active tag per record: replace any previous assignment.
      await DELETE.from(DB_TAGGED_ITEMS).where({ RecordId: Id })
      await INSERT.into(DB_TAGGED_ITEMS).entries({ ItemId: randomUUID(), RecordId: Id, Tag })
      await UPDATE(DB_RECORDS).set({ ChangedAt: new Date().toISOString() }).where({ Id })

      return SELECT.one.from(DB_RECORDS).where({ Id })
    })

    this.on('unassignTag', async req => {
      const { Id } = req.data
      const existing = await SELECT.one.from(DB_RECORDS).where({ Id })
      if (!existing) return req.error(404, `Record ${Id} not found`)

      await DELETE.from(DB_TAGGED_ITEMS).where({ RecordId: Id })
      await UPDATE(DB_RECORDS).set({ ChangedAt: new Date().toISOString() }).where({ Id })

      return SELECT.one.from(DB_RECORDS).where({ Id })
    })

    return super.init()
  }
}

