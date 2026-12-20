# MCP Server Article

Material for an article about exposing SAP back-end services to AI agents through the Model Context Protocol (MCP).

![status: draft](https://img.shields.io/badge/status-draft-orange)
![Language: JavaScript | CDS](https://img.shields.io/badge/Language-JavaScript%20%7C%20CDS-blue)
![Platform: SAP CAP | Node.js](https://img.shields.io/badge/Platform-SAP%20CAP%20%7C%20Node.js-blue)
![built with: CAP MCP plugin](https://img.shields.io/badge/built%20with-CAP%20MCP%20plugin-green)

## Contents

- [Article: abap-mcp-intro.md](design-doc/abap-mcp-intro.md) covers the MCP concepts (agent, CAP MCP, RAP endpoint), the options for grouping RAP services under MCP servers, the blueprint code, and how to run the server and connect it to Copilot CLI.
- [Blueprint README](mcp-blueprint/README.md) describes the CAP-based MCP server used in the article: project layout, handler patterns, the exposed tools, how to adapt it, credentials and how to run it.

## Folders

| Folder | Content |
|---|---|
| [design-doc](design-doc) | The article and its figures |
| [mcp-blueprint](mcp-blueprint) | The CAP MCP server code |