'use strict'
const { systemAHttp, csrfToken, esc, json, sapErr } = require('../lib/http')

async function createRecord({ data }) {
  const http  = systemAHttp()
  const token = await csrfToken(http)

  const res = await http.post('/Records', {
    Name:     data.name,
    Category: data.category
  }, {
    headers: {
      'x-csrf-token': token,
      'Content-Type': 'application/json'
    }
  }).catch(sapErr)

  return json(res.data?.d ?? res.data, http.lastRequestUrl)
}

async function updateRecordStatus({ data }) {
  const http  = systemAHttp()
  const token = await csrfToken(http)

  // Function import called as a POST with query-string parameters.
  const res = await http.post('/SetStatus', null, {
    params: {
      Id:     `'${esc(data.id)}'`,
      Status: `'${esc(data.status)}'`
    },
    headers: { 'x-csrf-token': token }
  }).catch(sapErr)

  return json(res.data?.d ?? res.data, http.lastRequestUrl)
}

module.exports = { createRecord, updateRecordStatus }
