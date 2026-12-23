# MCP Conceptual Overview

In this article I am going to describe how we built MCP servers on our ABAP projects. So far at the end of 2026 RAP Web API is just classic Web API.
They lack MCP specific annotations which can make them enabled MCP. At the same time CAP framework introduces so called AI native features. Among the features you can find MCP protocol. So the idea is just to wrap our RAP services into CAP MCP middleware.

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

Second and third approach suppose grouping multiple RAP services under umbrella CAP service. The division of RAP services inside CAP application is made via puting each abap service into separate file.

# MCP Blueprint

You can see the blueprint of MCP server inside this repository <https://github.com/IlyaPrusakou/abap-mcp-blueprint>.

The repository contains folders: design-doc folder and mcp-blueprint folder.
He design-doc folder contains source code of current article and additional materials. The mcp-blueprint folder has template code of MCP.

## 1. Project layout

<div align="center">

![Project layout of mcp-blueprint: package.json, .env.example, .gitignore, README.md and the srv folder with main-service.cds, main-service.js, credentials.js, lib/http.js, five handler files and metadata](./figures/fig-project-layout.png)

*Figure 7. Layout of the mcp-blueprint project: the service definition and its implementation in srv, one handler file per pattern, shared HTTP and credential code, and OData metadata files that serve as reference only.*

</div>

Inside MCP Blueprint project layout I would like to draw your attention to the sub folder handlers. Exactly inside this sub folder you can see 5 different JavaScript files. each Javascript file corresponds to single RAP ABAP service.
It shows how to gather multiple RAP services under CAP umbrella and to divide them logically. As a result we have the only one process to being spinning on localhost and/or deploy to cloud.

* mcp-blueprint/srv/handlers/assignment-actions.js
* mcp-blueprint/srv/handlers/guid-list-reads.js
* mcp-blueprint/srv/handlers/record-reads.js
* mcp-blueprint/srv/handlers/record-writes.js
* mcp-blueprint/srv/handlers/two-step-reads.js

## 2. Handler code

Let's down the anatomy our MCP CAP service.
All documentation you can find <https://cap.cloud.sap/docs/guides/ai/#cap-level-mcp-services>.

### Step 1. Service and entity definition in CDS

<div align="center">

![CDS listing of the service BlueprintService with its doc comment, the annotations @mcp and @mcp.instructions and the entity Records, lines 1 to 26 of main-service.cds, with line numbers](./figures/fig-cds-service.png)

*Figure 8. Service definition in CDS*

</div>

Firstly we have to define CDS service. The service has 4 anchor points

* MCP annotation - Row 6
* instruction annotation - row 7
* doc comments on service level - row 1 - 4
* doc comments on entity level - row 11 - 13

Details of each part you can read in official documentation for MCP CAP services. The main point is MCP annotation which is written on route number 6.
Exactly this annotation activates our CAP service as MCP. Other annotations basically give more information about MCP service  our agent model and all this information available the generated end point 'describe'.

<div align="center">

![CDS listing of the function listRecords with its doc comment, the annotations @title and @description and a doc comment on each parameter, lines 30 to 45 of main-service.cds, with line numbers](./figures/fig-cds-listrecords.png)

*Figure 9. Tool definition in CDS: a function becomes an MCP tool.*

</div>

Above you can see the definition of most important artifact in MCP service.
The majority of our functionality were wrapped into MCP tools. In General the tool is CAP action.

Main MCP specific parts are:

* Doc comments on row 30 - 33
* Title row 34
* Description row 35
* Parameter comments e.g. rows 37, 39, 41 and 43 

<div align="center">

![CDS listing of the annotate statement that adds a doc comment to each element of Records, lines 195 to 206 of main-service.cds, with line numbers](./figures/fig-cds-annotate.png)

*Figure 10. Doc comments for all elements of Records*

</div>

This part of code is continuation of entity definition and enriches entity definition with meta explanation of each entity field.

### Step 2. Handler implementation in JavaScript

<div align="center">

![JavaScript listing of the listRecords handler, lines 1 to 21 of record-reads.js, with line numbers](./figures/fig-js-listrecords.png)

*Figure 11. Handler of the listRecords tool*

</div>

On picture above you may see Javascript implementation of tool. Here we use HTTP client to make request to our ABAP backend. This is a place where our RAP services come to play.

Main milestones of implementation

* create HTTP client row 5
* prepair HTTP request and parameters row 7 - row 17
* HTTP request execution row 19
* MCP tool result processing Route 20

The Javascript implementation is in separate handler file which we have used to divide our app services logically.

For example mcp-blueprint/srv/handlers/record-reads.js.


### Step 3. Handler registration in main-service.js

<div align="center">

![JavaScript listing of main-service.js: the BlueprintService class whose init method registers the record-reads handlers with this.on, other registrations omitted, with line numbers](./figures/fig-js-main-service.png)

*Figure 12. Registration of the handlers: the init method binds each tool name to its handler function with this.on. The registrations of the other handler files are omitted.*

</div>

And the last step is expose our tool implementation in CDS service action.
In service implementation file

* import tool handler implementation row 3
* Registrate tool handler implementation under action name row 12 

# Running MCP

In this chapter I show you some technicales off running MCP service.
We are going to start up it locally. And finally we will add it as MCP server into the Copilot CLI.

## 1. Start the server

Let's go into service folder, install dependencies and run it locally.

```powershell
cd mcp-blueprint
npm install
npm run dev
```

The start-up log lists the served endpoints. For `BlueprintService` the MCP endpoint is `/mcp/blueprint` on `http://localhost:4000`.

<div align="center">

![Terminal output of npm start: cds-serve loads srv/main-service.cds, serves BlueprintService at /mcp/blueprint and listens on http://localhost:4000](./mcp-run.png)

</div>

On screen shot above the console output of startup process is shown.
From this output we may restore the exact url for our MCP server.
First part is server listening on <http://localhost:4000>, But it is server itself. We also need the end point for our MCP.
The name of the end point and path to it you can take from a little bit above.
It sounds like /mcp/blueprint.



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

# Conclusion

So in such a way you can build MCP servers for your product for example we had 8 Odata applications which we enabled as MCP servers and add as MCP servers to Claude CLI. As a result we could execute all operations via Claude code, write skills how to execute these operations and in which sequence, and even create multi step autonomous processes to test agenting use cases.
For sure it is not limited only your existing odata services you may generate custom RAP services exposing whatever you want.
