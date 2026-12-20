'use strict'

const path = require('path')
const { execSync } = require('child_process')

const ENV_FILE = path.join(__dirname, '..', '.env')

try {
  require('dotenv').config({ path: ENV_FILE, override: false })
} catch {
  // dotenv not available or file missing – continue
}

const CRED_TARGET     = process.env.SAP_CRED_TARGET     || 'MCP_BLUEPRINT'
const SSO_CRED_TARGET = process.env.SAP_SSO_CRED_TARGET || 'MCP_BLUEPRINT_SSO'

function readWindowsCredential(target) {
  if (process.platform !== 'win32') return null

  if (!/^[\w\-.:]+$/.test(target)) {
    throw new Error(`Credential target contains unsafe characters: "${target}"`)
  }

  const env = { ...process.env, _MCP_CRED_TARGET: target }

  try {
    const script = [
      'try {',
      '  $cm = [Windows.Security.Credentials.PasswordVault]::new()',
      '  $c  = $cm.Retrieve($env:_MCP_CRED_TARGET, $null)',
      '  $c.RetrievePassword()',
      '  Write-Output "$($c.UserName)`t$($c.Password)"',
      '} catch {}'
    ].join(' ')

    const result = execSync(
      `powershell -NoProfile -NonInteractive -Command "${script}"`,
      { timeout: 5000, env, stdio: ['ignore', 'pipe', 'ignore'] }
    ).toString().trim()

    if (result.includes('\t')) {
      const [user, pass] = result.split('\t')
      return { user: user.trim(), pass: pass.trim() }
    }
  } catch {
    // PasswordVault not available — try legacy DPAPI store
  }

  // Fallback: legacy Get-StoredCredential (requires CredentialManager module)
  try {
    const script = [
      '$cred = Get-StoredCredential -Target $env:_MCP_CRED_TARGET -ErrorAction Stop 2>$null',
      'if ($cred) { Write-Output "$($cred.UserName)`t$($cred.GetNetworkCredential().Password)" }'
    ].join('; ')

    const r = execSync(
      `powershell -NoProfile -NonInteractive -Command "${script}"`,
      { timeout: 5000, env, stdio: ['ignore', 'pipe', 'ignore'] }
    ).toString().trim()

    if (r.includes('\t')) {
      const [user, pass] = r.split('\t')
      return { user: user.trim(), pass: pass.trim() }
    }
  } catch {
    // Module not installed or credential not found
  }

  return null
}

function loadCredentials() {
  const baseUrl = process.env.SAP_BASE_URL?.replace(/\/+$/, '')
  const client  = process.env.SAP_CLIENT || ''

  if (!baseUrl) {
    throw new Error(
      'SAP_BASE_URL is not set.\n' +
      'Add it to .env or set it as an environment variable.\n' +
      'Example: SAP_BASE_URL=https://your-sap-host:44300'
    )
  }

  // ── Option 1: MYSAPSSO2 cookie ──────────────────────────────────────────
  let sso2Cookie = process.env.SAP_SSO2_COOKIE

  if (!sso2Cookie) {
    const ssoCred = readWindowsCredential(SSO_CRED_TARGET)
    if (ssoCred) sso2Cookie = ssoCred.pass
  }

  if (sso2Cookie) {
    const sessionCookie = process.env.SAP_SESSION_COOKIE
    return { baseUrl, client, authType: 'sso2', sso2Cookie, sessionCookie }
  }

  const winCred = readWindowsCredential(CRED_TARGET)
  if (winCred) {
    return { baseUrl, client, authType: 'basic', user: winCred.user, pass: winCred.pass }
  }

  // ── Option 3 & 4: .env / plain env vars ────────────────────────────────
  const user = process.env.SAP_USER
  const pass = process.env.SAP_PASSWORD
  if (user && pass) {
    return { baseUrl, client, authType: 'basic', user, pass }
  }

  throw new Error(
    'No SAP credentials found. Provide them via one of:\n\n' +
    '  1. MYSAPSSO2 cookie (SSO – no password needed):\n' +
    `       cmdkey /add:${SSO_CRED_TARGET} /user:SSO /pass:<cookie-value>\n` +
    '     Or add to .env:  SAP_SSO2_COOKIE=<value>\n\n' +
    '  2. Basic Auth via Windows Credential Manager:\n' +
    `       cmdkey /add:${CRED_TARGET} /user:<SAP_USER> /pass:<SAP_PASSWORD>\n\n` +
    '  3. .env file (SAP_USER + SAP_PASSWORD — never commit)\n\n' +
    '  4. Environment variables SAP_USER + SAP_PASSWORD'
  )
}

module.exports = { loadCredentials }
