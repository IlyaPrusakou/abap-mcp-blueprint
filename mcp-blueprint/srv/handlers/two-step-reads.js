'use strict'
const { systemAHttp, systemBHttp, esc, json, sapErr } = require('../lib/http')

async function getRecordsByTag({ data: { tag } }) {
  if (!tag) throw new Error('tag is required')

  // Step 1: find items in System B
  const httpB = systemBHttp()
  const itemsRes = await httpB.get('/TaggedItems', {
    params: {
      '$filter': `Tag eq '${esc(tag)}'`,
      '$select': 'ItemId,RecordId,Tag',
      '$top': 200
    }
  }).catch(sapErr)

  const items = itemsRes.data?.value ?? []

  // Step 2: fetch parent records from System A
  const recordIds = [...new Set(items.map(i => i.RecordId).filter(Boolean))]
  const records = []

  for (const id of recordIds) {
    const httpA = systemAHttp()
    const recRes = await httpA.get(`/BLUEPRINT_RECORDS_SRV/Records(${id})`, {
      params: { '$select': 'Id,Name,Status,Category' }
    }).catch(() => null)
    if (recRes?.data) records.push(recRes.data)
  }

  return json({ items, records }, httpB.lastRequestUrl)
}

async function getItemsByOwner({ data: { owner } }) {
  if (!owner) throw new Error('owner is required')

  const http = systemAHttp()

  // Step 1: records owned by this person
  const recRes = await http.get('/BLUEPRINT_SRV/Records', {
    params: {
      '$filter': `Owner eq '${esc(owner)}' and (Status eq 'O' or Status eq 'D')`,
      '$select': 'Id,Name,Status,Owner',
      '$top': 200
    }
  }).catch(sapErr)

  const records = recRes.data?.value ?? []

  // Step 2: open items for each record
  const items = []
  for (const rec of records) {
    const itemsRes = await http.get(
      `/BLUEPRINT_SRV/Records(${rec.Id})/to_Items`,
      {
        params: {
          '$filter': `(ItemStatus eq 'O' or ItemStatus eq 'B')`,
          '$select': 'ItemId,RecordId,ItemStatus,Description,Quantity',
          '$top': 100
        }
      }
    ).catch(() => null)
    if (itemsRes?.data?.value) items.push(...itemsRes.data.value)
  }

  return json({ records, items }, http.lastRequestUrl)
}

module.exports = { getRecordsByTag, getItemsByOwner }
