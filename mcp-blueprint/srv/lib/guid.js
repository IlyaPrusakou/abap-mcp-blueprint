'use strict'

// OData V4 GUIDs are unquoted, so anything that is not a GUID is rejected.
function guid(s) {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s || '')) {
    throw new Error(`"${s}" is not a valid GUID`)
  }
  return s
}

module.exports = { guid }
