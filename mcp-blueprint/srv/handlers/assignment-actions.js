'use strict'
const { systemAHttp, csrfToken, esc, json, sapErr } = require('../lib/http')

async function recordFI(http, token, fiName, recordId, extra = {}) {
  const params = {
    Id: `'${esc(recordId)}'`,
    ...extra
  }
  const res = await http.post(`/${fiName}`, null, {
    params,
    headers: { 'x-csrf-token': token }
  }).catch(sapErr)
  return json(res.data?.d ?? res.data, http.lastRequestUrl)
}

async function assignOwner({ data }) {
  const http = systemAHttp(); const token = await csrfToken(http)
  return recordFI(http, token, 'AssignOwner', data.recordId, {
    Owner: `'${esc(data.owner)}'`
  })
}

async function unassignOwner({ data }) {
  const http = systemAHttp(); const token = await csrfToken(http)
  return recordFI(http, token, 'UnassignOwner', data.recordId)
}

async function assignTag({ data }) {
  const http = systemAHttp(); const token = await csrfToken(http)
  return recordFI(http, token, 'AssignTag', data.recordId, {
    Tag: `'${esc(data.tag)}'`
  })
}

async function unassignTag({ data }) {
  const http = systemAHttp(); const token = await csrfToken(http)
  return recordFI(http, token, 'UnassignTag', data.recordId)
}

module.exports = { assignOwner, unassignOwner, assignTag, unassignTag }
