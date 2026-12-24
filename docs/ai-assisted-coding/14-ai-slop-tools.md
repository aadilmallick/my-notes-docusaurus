
## Context engineering tools

### Graphify

1. Install globally via `uv`
2. Add the skill and create the graph in your current project:

```bash
graphify install 
```

## Search tools

### brave search

Brave search has 1000 searches free a month, and uses an MCP server with an API key:

```json
{
  "mcpServers": {
    "brave-search": {
      "command": "npx",
      "args": ["-y", "@brave/brave-search-mcp-server", "--transport", "stdio"],
      "env": {
        "BRAVE_API_KEY": "YOUR_API_KEY_HERE"
      }
    }
  }
}
```

### searxng

Searxng is a free and open source solution with an MCP that runs locally:

```json
{
  "mcpServers": {
    "searxng": {
      "command": "npx",
      "args": ["-y", "mcp-searxng"],
      "env": {
        "SEARXNG_URL": "http://localhost:8080"
      }
    }
  }
}

```

### Firecrawl

Firecrawl is both a self-hostable and paid cloud solution which comes with a CLI and MCP.

