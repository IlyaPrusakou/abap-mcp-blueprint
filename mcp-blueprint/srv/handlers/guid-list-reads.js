'use strict'
const { systemAHttp, json, sapErr } = require('../lib/http')
const { guid } = require('../lib/guid')

function buildIdOrFilter(ids, field = 'Id') {
  return (ids || '').split(',').map(s => s.trim()).filter(Boolean)
    .map(id => `${field} eq ${guid(id)}`)
    .join(' or ')
}

async function getRecordsByIds({ data: { ids } }) {
  const filter = buildIdOrFilter(ids, 'Id')
  if (!filter) throw new Error('ids is required — provide at least one ID')

  const http = systemAHttp()
  const res = await http.get('/BLUEPRINT_RECORDS_LIST_SRV/Records', {
    params: {
      '$filter': filter,
      '$select': 'Id,Name,Status,Category,Description,CreatedAt,ChangedAt',
      '$top': 500
    }
  }).catch(sapErr)
  return json(res.data?.value ?? res.data, http.lastRequestUrl)
}

async function getItemsByRecordIds({ data: { recordIds } }) {
  const filter = buildIdOrFilter(recordIds, 'RecordId')
  if (!filter) throw new Error('recordIds is required — provide at least one ID')

  const http = systemAHttp()
  const res = await http.get('/BLUEPRINT_RECORDS_LIST_SRV/Items', {
    params: {
      '$filter': filter,
      '$select': 'ItemId,RecordId,Description,Quantity,Unit',
      '$top': 500
    }
  }).catch(sapErr)
  return json(res.data?.d?.results ?? res.data, http.lastRequestUrl)
}

module.exports = { getRecordsByIds, getItemsByRecordIds }
