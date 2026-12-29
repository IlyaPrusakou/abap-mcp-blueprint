'use strict'
const { systemAWriteHttp, csrfToken, json, sapErr } = require('../lib/http')
const { guid } = require('../lib/guid')

async function createRecord({ data }) {
  const http  = systemAWriteHttp()
  const token = await csrfToken(http)

  const res = await http.post('/createRecord', {
    name:     data.name,
    category: data.category
  }, {
    headers: {
      'x-csrf-token': token,
      'Content-Type': 'application/json'
    }
  }).catch(sapErr)

  return json(res.data?.d ?? res.data, http.lastRequestUrl)
}

async function updateRecordStatus({ data }) {
  const http  = systemAWriteHttp()
  const token = await csrfToken(http)

  const res = await http.post('/setStatus', {
    id:     guid(data.id),
    status: data.status
  }, {
    headers: { 'x-csrf-token': token }
  }).catch(sapErr)

  return json(res.data?.d ?? res.data, http.lastRequestUrl)
}

module.exports = { createRecord, updateRecordStatus }
