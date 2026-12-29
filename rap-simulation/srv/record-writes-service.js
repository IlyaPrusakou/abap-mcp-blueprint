'use strict'
const cds = require('@sap/cds')
const { randomUUID } = require('crypto')

const DB_RECORDS = 'rap.sim.Records'

module.exports = class RecordWritesService extends cds.ApplicationService {
  async init() {
    this.on('createRecord', async req => {
      const { name, category } = req.data
      const id = randomUUID()

      await INSERT.into(DB_RECORDS).entries({
        Id: id, Name: name, Category: category, Status: 'O'
      })

      return SELECT.one.from(DB_RECORDS).where({ Id: id })
    })

    this.on('setStatus', async req => {
      const { id, status } = req.data
      const existing = await SELECT.one.from(DB_RECORDS).where({ Id: id })
      if (!existing) return req.error(404, `Record ${id} not found`)

      await UPDATE(DB_RECORDS).set({ Status: status }).where({ Id: id })

      return SELECT.one.from(DB_RECORDS).where({ Id: id })
    })

    return super.init()
  }
}

