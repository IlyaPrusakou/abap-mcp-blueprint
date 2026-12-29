'use strict'
const { systemAAssignHttp, csrfToken, json, sapErr } = require('../lib/http')
const { guid } = require('../lib/guid')

async function recordFI(http, token, actionName, recordId, extra = {}) {
  const res = await http.post(`/${actionName}`, {
    Id: guid(recordId),
    ...extra
  }, {
    headers: { 'x-csrf-token': token }
  }).catch(sapErr)
  return json(res.data?.d ?? res.data, http.lastRequestUrl)
}

async function assignOwner({ data }) {
  const http = systemAAssignHttp(); const token = await csrfToken(http)
  return recordFI(http, token, 'assignOwner', data.recordId, {
    Owner: data.owner
  })
}

async function unassignOwner({ data }) {
  const http = systemAAssignHttp(); const token = await csrfToken(http)
  return recordFI(http, token, 'unassignOwner', data.recordId)
}

async function assignTag({ data }) {
  const http = systemAAssignHttp(); const token = await csrfToken(http)
  return recordFI(http, token, 'assignTag', data.recordId, {
    Tag: data.tag
  })
}

async function unassignTag({ data }) {
  const http = systemAAssignHttp(); const token = await csrfToken(http)
  return recordFI(http, token, 'unassignTag', data.recordId)
}

module.exports = { assignOwner, unassignOwner, assignTag, unassignTag }
