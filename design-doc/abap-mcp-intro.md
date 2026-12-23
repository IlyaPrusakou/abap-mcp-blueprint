# ABAP MCP Server

<div align="center">

# **EXPOSING SAP ABAP RAP SERVICES AS MCP SERVERS VIA CAP MIDDLEWARE**

***Ilya Prusakou***  
***ABAP Developer & Researcher***

</div>

## Abstract

Existing SAP ABAP RESTful Application Programming Model (RAP) Web APIs and legacy HTTP-accessible services (e.g., OData and SOAP endpoints) lack native Model Context Protocol (MCP) annotations required for direct consumption by large language model (LLM) agents. This paper presents a middleware architecture that wraps ABAP/RAP services in a SAP Cloud Application Programming Model (CAP) application annotated for MCP. The article evaluates three deployment and grouping topologies: one to one MCP binding, intermediate grouping, and single process umbrella CAP services backed by logically devided JavaScript handlers, and provide a reference implementation (`mcp-blueprint`).

**KEYWORDS:** *Model Context Protocol (MCP), SAP ABAP, RAP Services, CAP Middleware, Umbrella CAP Application, Handler Partitioning, CDS Annotations, Describe Endpoint, Query Endpoint, Execute Endpoint, OData Integration.*

## MCP Conceptual Overview

In this article I am going to describe how I built MCP servers on my ABAP projects. So far, at the end of 2026, RAP Web APIs are still just classic Web APIs. They lack MCP-specific annotations to make them MCP-enabled. At the same time, CAP introduces so-called AI-native features, including the MCP protocol. So the idea is just to wrap our RAP services into CAP MCP middleware.
So let me show how to enable your ABAP code as MCP tools.

### 1 Agent

<div align="center">

![Agent layer: Claude, Copilot etc; CAP Agent; LangGraph App](./figures/fig-agent.png)

*Figure 1. The agent layer: the clients that talk to the MCP server*

</div>

During my experiments, I have built different types of agents. For example, I tried to use Claude/Copilot CLIs, the Claude extension in VS Code  etc as agent brain.
Apart from that, I built couple simple LangGraph applications, where I wrapped the invocation of CAP MCP tools into Python functions. Each of these functions was marked with a tool annotation and fed to the LLM.

### 2 CAP MCP

<div align="center">

![CAP MCP: Describe, Query, Execute](./figures/fig-cap-mcp.png)

*Figure 2. The CAP MCP layer exposes a service to the agent through three endpoints: describe the model, query data and execute actions.*

</div>

The central point in our custom MCP is a small CAP application annotated with an MCP annotation. This annotation generates three endpoints: describe, query, and execute.
The first one describes information about MCP itself. The second one gives us the possibility to execute CQL queries on exposed entities. The third one, which is the most interesting for us, exposes actions defined inside the service's CDS schema as MCP tools.
The CAP application is needed to make our raw ABAP API an active MCP and visible to the agent.

### 3 RAP Endpoint

<div align="center">

![RAP Endpoint: endpoint layer (Web API, UI OData) on top of source layer (database table, functional module, ABAP class, BOPF object)](./figures/fig-rap-endpoint.png)

*Figure 3. A RAP endpoint: an endpoint layer (Web API and UI OData, versions V2 and V4) on top of a source layer (database table, function module, ABAP class or BOPF object).*

</div>

The ABAP part contains two main layers. The first one is the endpoint layer - basically exposed Web APIs or OData services.
The second layer is our data sources. They can be database tables, ABAP classes, function modules, and BOPF objects wrapped in RAP services. Basically you can reuse all your old OData, SOAP services even without RAP. The only precondition is that they must be available outside the system via http, etc. In this article we mainly concentrate on CAP layer because it is the most intrinsic part.

## Grouping RAP

A separate chapter is dedicated to how to group RAP services together with CAP services.
Below you can see different approaches that I tested. Basically they vary from a one to one concept to building a mega CAP application gathering all RAP services, including an intermediate variant with several CAP services grouping some number of RAP services. My personal preference is gathering multiple RAP services under one or a couple of umbrella CAP services and preserve only logical division of RAP services inside a big CAP service.

### 1. Group RAP under four MCPs

<div align="center">

![Four MCPs, each exposing one RAP service: MCP_1 with RAP_A, MCP_2 with RAP_B, MCP_3 with RAP_C, MCP_4 with RAP_D](./figures/fig-group-four.png)

*Figure 4. Variant 1: every RAP service is exposed through its own MCP server.*

</div>

When we are using one to one binding between CAP and RAP services, we can run into the problem that we have to maintain a huge number of applications running locally or deployed to a cloud platform.

### 2. Group RAP under two MCPs

<div align="center">

![Two MCPs: MCP_1 groups RAP_A and RAP_B, MCP_2 groups RAP_C and RAP_D](./figures/fig-group-two.png)

*Figure 5. Variant 2: the RAP services are grouped, two per MCP server.*

</div>

### 3. Group all RAP under one MCP

<div align="center">

![One MCP, MCP_1, grouping RAP_A, RAP_B, RAP_C and RAP_D](./figures/fig-group-one.png)

*Figure 6. Variant 3: all RAP services are exposed through a single MCP server.*

</div>

The second and third approaches assume grouping multiple RAP services under an umbrella CAP service. The division of RAP services inside the CAP application is done by putting each ABAP service in a separate file.

## MCP Blueprint

You can see the blueprint of the MCP server in this repository <https://github.com/IlyaPrusakou/abap-mcp-blueprint>.

The repository contains two folders: design-doc and mcp-blueprint. The design-doc folder contains the source of the current article and additional materials. The mcp-blueprint folder has MCP template code.

### 1. Project layout

<div align="center">

![Project layout of mcp-blueprint: package.json, .env.example, .gitignore, README.md and the srv folder with main-service.cds, main-service.js, credentials.js, lib/http.js, five handler files and metadata](./figures/fig-project-layout.png)

*Figure 7. Layout of the mcp-blueprint project: the service definition and its implementation in srv, one handler file per RAP service, shared HTTP and credential code, and OData metadata files that serve as reference only.*

</div>

Inside the MCP Blueprint project layout, I would like to draw your attention to the subfolder mcp-blueprint/srv/handlers. Exactly inside this subfolder, you can see 5 different JavaScript files. Each JavaScript file corresponds to a single RAP ABAP service. It shows how to gather multiple RAP services under a CAP umbrella and divide them logically. As a result, we have only one process spinning on localhost and/or deployed to the cloud.

Logical devision of RAP services under CAP MCP:

* mcp-blueprint/srv/handlers/assignment-actions.js
* mcp-blueprint/srv/handlers/guid-list-reads.js
* mcp-blueprint/srv/handlers/record-reads.js
* mcp-blueprint/srv/handlers/record-writes.js
* mcp-blueprint/srv/handlers/two-step-reads.js

### 2. Handler code

Let me break down the anatomy our MCP CAP service implementation.
All documentation about CAP MCP is located <https://cap.cloud.sap/docs/guides/ai/#cap-level-mcp-services>.

#### Step 1. Service and entity definition in CDS

<div align="center">

![CDS listing of the service BlueprintService with its doc comment, the annotations @mcp and @mcp.instructions and the entity Records, lines 1 to 26 of main-service.cds, with line numbers](./figures/fig-cds-service.png)

*Figure 8. Service definition in CDS*

</div>

First, we have to define the CDS service. The service has four anchor points:

* MCP annotation - row 6
* Instruction annotation - row 7
* Doc comments on service level - row 1 - 4
* Doc comments on entity level - row 11 - 13

Details of each part can be read in the official documentation for MCP CAP services. The main point is the MCP annotation, which is written on row number 6. Exactly this annotation activates our CAP service as an MCP server.
Other annotations basically give more information about the MCP service for our agent model, and all this information is available at the generated Describe endpoint.

<div align="center">

![CDS listing of the function listRecords with its doc comment, the annotations @title and @description and a doc comment on each parameter, lines 30 to 45 of main-service.cds, with line numbers](./figures/fig-cds-listrecords.png)

*Figure 9. Tool definition in CDS: a function becomes an MCP tool.*

</div>

Above you can see the definition of the most important artifact in an MCP service. The majority of our functionality was wrapped into MCP tools. In general, the tool is a CAP action.

The main MCP specific parts are:

* Doc comments - row 30 - 33
* Title - row 34
* Description - row 35
* Parameter comments - rows 37, 39, 41 and 43

<div align="center">

![CDS listing of the annotate statement that adds a doc comment to each element of Records, lines 195 to 206 of main-service.cds, with line numbers](./figures/fig-cds-annotate.png)

*Figure 10. Doc comments for all elements of Records*

</div>

This part of the code is a continuation of the entity definition and enriches it with metadata descriptions for each field.

#### Step 2. Handler implementation in JavaScript

<div align="center">

![JavaScript listing of the listRecords handler, lines 1 to 21 of record-reads.js, with line numbers](./figures/fig-js-listrecords.png)

*Figure 11. Handler of the listRecords tool*

</div>

In the picture above, you may see the JavaScript implementation of the tool. Here we use an HTTP client to make a request to our ABAP backend. This is the place where our RAP services come into play.

Main milestones of implementation:

* create HTTP client - row 5
* prepare HTTP request and parameters - row 7 - row 17
* HTTP request execution - row 19
* MCP tool result processing - row 20

The JavaScript implementation is in a separate handler file, which we use to divide our RAP services logically.
Look at mcp-blueprint/srv/handlers/record-reads.js.

#### Step 3. Handler registration in main-service.js

<div align="center">

![JavaScript listing of main-service.js: the BlueprintService class whose init method registers the record-reads handlers with this.on, other registrations omitted, with line numbers](./figures/fig-js-main-service.png)

*Figure 12. Registration of the handlers*

</div>

And the last step is exposing our tool implementation in the CDS service action.
In the service implementation file:

* Import the tool handler implementation - row 3
* Register the tool handler implementation under the action name - row 12

## Running MCP

In this chapter, I show you how to run the MCP service. We are going to start it up locally, and finally we will add it as an MCP server to the Copilot CLI.

### 1. Start the server

Let's go into service folder, install dependencies and run it locally.

```powershell
cd mcp-blueprint
npm install
npm run dev
```

<div align="center">

![Terminal output of npm start: cds-serve loads srv/main-service.cds, serves BlueprintService at /mcp/blueprint and listens on http://localhost:4000](./mcp-run.png)

</div>

In the screenshot above, the console output of the startup process is shown. From this output, we can determine the exact URL for our MCP server. The first part is the server listening on http://localhost:4000, but that is just the server itself. We also need the endpoint for our MCP server. You can take the endpoint name and path from just above - /mcp/blueprint.

### 2. Connect Copilot CLI

In Copilot CLI, add a new MCP server with type HTTP and the endpoint URL.

<div align="center">

![Copilot CLI Edit Server form for the server blueprint: type HTTP, URL http://localhost:4000/mcp/blueprint, no headers](./mcp-details.png)

</div>

### 3. Installed servers

<div align="center">

![Copilot CLI MCP screen listing the installed servers: blueprint (user scope) and the built-in GitHub MCP Server](./mcp-list.png)

</div>

### 4. Server details and tools

<div align="center">

![Copilot CLI details of the MCP server blueprint, listing its 16 tools with the descriptions taken from the CDS model](./mcp-details_2.png)

</div>

## Conclusion

So in such a way you can build MCP servers for your product for example we had 8 Odata applications which we enabled as MCP servers and add as MCP servers to Claude CLI. As a result we could execute all operations via Claude code, write skills how to execute these operations and in which sequence, and even create multi step autonomous processes to test agenting use cases.
For sure it is not limited only your existing odata services you may generate custom RAP services exposing whatever you want.

This way, you can build MCP servers for your product - for example, I had 8 OData applications that I enabled as MCP servers and added to the Claude CLI. As a result, I could execute all operations via Claude Code, write skills on how to execute these operations and in which sequence, and even create multi-step autonomous processes to test agentic use cases.

For sure, it is not limited only to your existing OData services. You can generate custom RAP services exposing whatever you want.