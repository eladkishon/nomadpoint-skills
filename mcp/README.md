# NomadPoint MCP servers

Two remote servers. Nothing to install: point your MCP client at the URL.

| Server | URL | Auth | What it does |
|---|---|---|---|
| `app.nomadpoint/travel-facts` | `https://nomadpoint.app/mcp-public` | none | Visa rules per passport, Schengen 90/180 day counts, save a planned trip as a claimable itinerary |
| `app.nomadpoint/nomadpoint` | `https://nomadpoint.app/mcp` | OAuth 2.1 (discovered from `/.well-known/oauth-protected-resource`) | Read and edit your own NomadPoint trips: stays, flights, accommodation, activities, visas, documents, budget, notes, sharing and friends, plus live flights, entry requirements and weather |

`server.json` and `server-public.json` are the manifests published to the
[official MCP registry](https://registry.modelcontextprotocol.io). The server code is not in this repo.

Docs: https://nomadpoint.app/developers
