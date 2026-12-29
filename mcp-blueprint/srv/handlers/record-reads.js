'use strict'
const { systemAHttp, systemBHttp, esc, json, sapErr } = require('../lib/http')
const { guid } = require('../lib/guid')

async function listRecords({ data: { status, category, top, search } }) {
  const http = systemAHttp()

  const filters = []
  if (status)   filters.push(`Status eq '${esc(status)}'`)
  if (category) filters.push(`Category eq '${esc(category)}'`)

  const params = {
    '$top':     top || 50,
    '$orderby': 'Name',
    '$select':  'Id,Name,Status,Category,Description,CreatedAt,CreatedBy,ChangedAt,ChangedBy'
  }
  if (filters.length) params['$filter'] = filters.join(' and ')
  if (search)         params['$search'] = search

  const res = await http.get('/BLUEPRINT_RECORDS_SRV/Records', { params }).catch(sapErr)
  return json(res.data?.value ?? res.data, http.lastRequestUrl)
}

async function getRecord({ data: { id } }) {
  const http = systemAHttp()
  const res = await http.get(`/BLUEPRINT_RECORDS_SRV/Records(${guid(id)})`, {
    params: { '$select': 'Id,Name,Status,Category,Description,CreatedAt,CreatedBy,ChangedAt,ChangedBy' }
  }).catch(sapErr)
  return json(res.data?.d ?? res.data, http.lastRequestUrl)
}

async function listItems({ data: { recordId } }) {
  const http = systemAHttp()
  const res = await http.get(`/BLUEPRINT_RECORDS_SRV/Records(${guid(recordId)})/to_Items`, {
    params: {
      '$skip': 0,
      '$top':  250,
      '$select': 'ItemId,RecordId,Description,Quantity,Unit',
      '$count': true
    }
  }).catch(sapErr)
  return json(res.data?.value ?? res.data, http.lastRequestUrl)
}

async function listRelatedEntities({ data: { key } }) {
  if (!key) throw new Error('key is required')

  const http = systemBHttp()
  const res = await http.get('/RelatedEntities', {
    params: {
      '$filter': `ParentKey eq ${guid(key)}`,
      '$select': 'EntityId,ParentKey,Label,Value',
      '$top': 500
    }
  }).catch(sapErr)
  return json(res.data?.value ?? res.data, http.lastRequestUrl)
}

module.exports = { listRecords, getRecord, listItems, listRelatedEntities }
