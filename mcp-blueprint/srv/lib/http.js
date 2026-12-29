'use strict'
const axios = require('axios')
const { loadCredentials } = require('../credentials')

// OData V4 paths of the local rap-simulation. System A services share one root,
// so each handler adds the service name itself.
const SYSTEM_A_SRV        = '/odata/v4'
const SYSTEM_A_WRITE_SRV  = '/odata/v4/BLUEPRINT_WRITE_SRV'
const SYSTEM_A_ASSIGN_SRV = '/odata/v4/BLUEPRINT_ASSIGN_SRV'
const SYSTEM_B_SRV        = '/odata/v4/BLUEPRINT_B_SRV'

function makeHttpClient(srvPath) {
  const creds = loadCredentials()

  const config = {
    baseURL: creds.baseUrl + srvPath,
    params:  { 'sap-client': creds.client },
    headers: { Accept: 'application/json' },
    timeout: 30000
  }

  if (creds.authType === 'sso2') {
    const parts = [`MYSAPSSO2=${creds.sso2Cookie}`]
    if (creds.sessionCookie) {
      // The cookie name is system-specific; set SAP_SESSION_COOKIE_NAME if the default does not match.
      const cookieName = process.env.SAP_SESSION_COOKIE_NAME || 'SAP_SESSIONID'
      parts.push(`${cookieName}=${creds.sessionCookie}`)
    }
    config.headers['Cookie'] = parts.join('; ')
  } else {
    config.auth = { username: creds.user, password: creds.pass }
  }

  config.paramsSerializer = params =>
    Object.entries(params)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&')

  const instance = axios.create(config)

  instance.interceptors.request.use(cfg => {
    if (cfg.method === 'get') cfg.params = { ...cfg.params, '$format': 'json' }
    const qs = cfg.params ? '?' + config.paramsSerializer(cfg.params) : ''
    instance.lastRequestUrl = decodeURIComponent(
      `${(cfg.method || 'GET').toUpperCase()} ${cfg.baseURL}${cfg.url}${qs}`
    )
    console.log(`[MCP] ${instance.lastRequestUrl}`)
    return cfg
  })

  return instance
}

async function csrfToken(http) {
  const res = await http.get('/', { headers: { 'x-csrf-token': 'Fetch' } })
  return res.headers['x-csrf-token']
}

// Doubled single quotes cannot break out of an OData string literal.
function esc(s) { return (s || '').replace(/'/g, "''") }

function json(data, requestUrl) {
  if (Array.isArray(data)) {
    return JSON.stringify({ results: data, _requestUrl: requestUrl }, null, 2)
  }
  const out = typeof data === 'object' && data !== null ? data : { result: data }
  if (requestUrl) out._requestUrl = requestUrl
  return JSON.stringify(out, null, 2)
}

function sapErr(e) {
  throw new Error(JSON.stringify(e.response?.data ?? e.message))
}

const systemAHttp       = () => makeHttpClient(SYSTEM_A_SRV)
const systemAWriteHttp  = () => makeHttpClient(SYSTEM_A_WRITE_SRV)
const systemAAssignHttp = () => makeHttpClient(SYSTEM_A_ASSIGN_SRV)
const systemBHttp       = () => makeHttpClient(SYSTEM_B_SRV)

module.exports = { systemAHttp, systemAWriteHttp, systemAAssignHttp, systemBHttp, csrfToken, esc, json, sapErr }
