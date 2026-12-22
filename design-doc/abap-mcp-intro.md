# MCP Conceptual Overview

## 1 Agent

<div align="center">

![Agent layer: Claude, Copilot etc; CAP Agent; LangGraph App](./figures/fig-agent.png)

*Figure 1. The agent layer: the clients that talk to the MCP server, such as an assistant like Claude or Copilot, a CAP agent or a LangGraph application.*

</div>

During our experiments with different types of agents, we used different types of CLIs. For example, we tried to use claude, copilot CLIs, claude extension in VS code.
We know that the CAP official documentation gives us a pai-native approach to build agents. Apart of that we built LandGraph applications, where we wrapped the invocation of our MPC tools into Python functions. Each of these functions were marked with tool annotation and fed to LLM.



## 2 CAP MCP

<div align="center">

![CAP MCP: Describe, Query, Execute](./figures/fig-cap-mcp.png)

*Figure 2. The CAP MCP layer exposes a service to the agent through three capabilities: describe the model, query data and execute actions.*

</div>

The central point in our custom MCP is small CAP application annotated with MCP annotation. This annotation will generate three end points: descrive, query and execute. 
The first one describes information about MCP itself. 
Second one gives us possibility to execute CQL Queries to exposed Entities. 
The third one, which is the most interesting for us, will expose actions defined inside service CDS schema as MCP tools.
The CAP Application is needed to make our raw ABAP API as Active MCP and visible to the agent.


## 3 RAP Endpoint

<div align="center">

![RAP Endpoint: endpoint layer (Web API, UI OData) on top of source layer (database table, functional module, ABAP class, BOPF object)](./figures/fig-rap-endpoint.png)

*Figure 3. A RAP endpoint: an endpoint layer (Web API and UI OData, versions V2 and V4) on top of a source layer (database table, function module, ABAP class or BOPF object).*

</div>


Abap part contain two main layers. The first one is endpoints layer. Basically it is exposed web API or ODATA Data Services. The second player is our data sources. they can be database tables, abap classes, functional modules, classes and functional modules and BOPF objects wrapped in RAP services.





# Grouping RAP

Separate chapter is dedicated to the question how to group rap services together with cap services. Below you can see different approaches which I test basically they very from one to one concept to building mega cap application gathering all rap services. Including intermediate variant when we have some number of cap services which is grouping some number of RAP services.
My personal preference is gathering multiple RAP services under one or couple umbrella cap services. I preserve only logical division of RAP services inside big CAP service.


## 1. Group RAP under four MCPs

<div align="center">

![Four MCPs, each exposing one RAP service: MCP_1 with RAP_A, MCP_2 with RAP_B, MCP_3 with RAP_C, MCP_4 with RAP_D](./figures/fig-group-four.png)

*Figure 4. Variant 1: every RAP service is exposed through its own MCP server.*

</div>

When we are using one to one binding between CAP and RAB services we can run into the problem that we have to maintain huge amount applications running locally or deployed to cloud platform.


## 2. Group RAP under two MCPs

<div align="center">

![Two MCPs: MCP_1 groups RAP_A and RAP_B, MCP_2 groups RAP_C and RAP_D](./figures/fig-group-two.png)

*Figure 5. Variant 2: the RAP services are grouped, two per MCP server.*

</div>

## 3. Group all RAP under one MCP

<div align="center">

![One MCP, MCP_1, grouping RAP_A, RAP_B, RAP_C and RAP_D](./figures/fig-group-one.png)

*Figure 6. Variant 3: all RAP services are exposed through a single MCP server.*

</div>

second and third approach suppose grouping multiple LAB services under umbrella CAB service. The division of LAP services inside CAP application is made via puting each abap service into separate file - logically. 



# MCP Blueprint

The `mcp-blueprint` folder holds a minimal CAP-based MCP server. It uses the `@cap-js/mcp` plugin to expose SAP OData V2 back-end services as MCP tools. To reuse it for another SAP API, replace the service paths, adjust the CDS tool definitions and rename the handlers.

## 1. Project layout

<div align="center">

![Project layout of mcp-blueprint: package.json, .env.example, .gitignore, README.md and the srv folder with main-service.cds, main-service.js, credentials.js, lib/http.js, five handler files and metadata](./figures/fig-project-layout.png)

*Figure 7. Layout of the mcp-blueprint project: the service definition and its implementation in srv, one handler file per pattern, shared HTTP and credential code, and OData metadata files that serve as reference only.*

</div>

## 2. Handler code

### Step 1. Service and entity definition in CDS

<div align="center">

![CDS listing of the service BlueprintService with its doc comment, the annotations @mcp and @mcp.instructions and the entity Records, lines 1 to 26 of main-service.cds, with line numbers](./figures/fig-cds-service.png)

*Figure 8. Service definition in CDS: the doc comment and the @mcp and @mcp.instructions annotations describe the service to the model, and the entity Records declares the shape of the data the tools return.*

![CDS listing of the function listRecords with its doc comment, the annotations @title and @description and a doc comment on each parameter, lines 30 to 45 of main-service.cds, with line numbers](./figures/fig-cds-listrecords.png)

*Figure 9. Tool definition in CDS: a function becomes an MCP tool. The model reads its doc comment, @title, @description and the comment on each parameter.*

![CDS listing of the annotate statement that adds a doc comment to each element of Records, lines 195 to 206 of main-service.cds, with line numbers](./figures/fig-cds-annotate.png)

*Figure 10. Doc comments for all elements of Records, added in one place with annotate ... with { ... }.*

</div>

### Step 2. Handler implementation in JavaScript

<div align="center">

![JavaScript listing of the listRecords handler, lines 1 to 21 of record-reads.js, with line numbers](./figures/fig-js-listrecords.png)

*Figure 11. Handler of the listRecords tool: it builds the OData filter from the input, calls System A and returns the result as a JSON string.*

</div>

### Step 3. Handler registration in main-service.js

<div align="center">

![JavaScript listing of main-service.js: the BlueprintService class whose init method registers the record-reads handlers with this.on, other registrations omitted, with line numbers](./figures/fig-js-main-service.png)

*Figure 12. Registration of the handlers: the init method binds each tool name to its handler function with this.on. The registrations of the other handler files are omitted.*

</div>

# Running MCP

## 1. Start the server

```powershell
cd mcp-blueprint
npm install
npm run dev
```

The start-up log lists the served endpoints. For `BlueprintService` the MCP endpoint is `/mcp/blueprint` on `http://localhost:4000`.

<div align="center">

![Terminal output of npm start: cds-serve loads srv/main-service.cds, serves BlueprintService at /mcp/blueprint and listens on http://localhost:4000](./mcp-run.png)

</div>

## 2. Connect Copilot CLI

In Copilot CLI add a new MCP server with type HTTP and the endpoint URL.

<div align="center">

![Copilot CLI Edit Server form for the server blueprint: type HTTP, URL http://localhost:4000/mcp/blueprint, no headers](./mcp-details.png)

</div>

## 3. Installed servers

<div align="center">

![Copilot CLI MCP screen listing the installed servers: blueprint (user scope) and the built-in GitHub MCP Server](./mcp-list.png)

</div>

## 4. Server details and tools

<div align="center">

![Copilot CLI details of the MCP server blueprint, listing its 16 tools with the descriptions taken from the CDS model](./mcp-details_2.png)

</div>


