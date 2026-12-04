# Embedded Engine Contract v1

The portal does not rewrite upstream engines. Each engine remains an independent application and is embedded by `iframe` on a local loopback port.

## Engine registration

`integrations/modules.json` is the source of truth for:

- module id and repository URL
- upstream license identifier
- local port and launch command
- the module's teaching responsibility
- whether installation is optional / heavyweight

## Parent → engine message

When an iframe loads, the portal sends:

```json
{
  "channel": "ai-learning-lab",
  "version": 1,
  "type": "init",
  "locale": "zh-CN",
  "moduleId": "transformer",
  "concepts": ["Tokenization", "Embedding", "Attention"]
}
```

## Engine → parent messages

An upstream adapter may send the following messages to `window.parent`:

```json
{"channel":"ai-learning-lab","version":1,"type":"ready","moduleId":"transformer"}
{"channel":"ai-learning-lab","version":1,"type":"concept","name":"Attention"}
{"channel":"ai-learning-lab","version":1,"type":"progress","moduleId":"transformer","percent":65}
{"channel":"ai-learning-lab","version":1,"type":"fullscreen"}
```

The portal accepts messages only from the allow-listed loopback origins for the registered ports. Messages are hints for navigation/progress, never authorization for file access or privileged operations.

## Integration principle

Do not monkey-patch upstream internal state. If an upstream engine does not implement this contract, it remains usable as a standalone iframe. A thin adapter may be added later, under the upstream license, to translate its own events into the contract.

## Portal → environment status API

`GET /api/status` is served by the loopback-only portal process. It is read-only and returns engine readiness without exposing process IDs, local filesystem paths, environment variables or log content.

Example response (illustrative status values):

```json
{
  "ok": true,
  "portalUrl": "http://127.0.0.1:8765/",
  "portalPort": 8765,
  "localOnly": true,
  "engines": [
    {
      "id": "transformer",
      "name": "Transformer Explainer",
      "port": 5173,
      "installed": false,
      "dependenciesReady": false,
      "online": false
    }
  ]
}
```

Interpretation:

- `installed`: the expected upstream source entry point exists.
- `dependenciesReady`: the runtime dependency marker/directory exists.
- `online`: a TCP connection to the registered loopback port succeeds.

`online` does not imply model weights are loaded or inference is ready. The endpoint is not an engine control API and cannot start, stop, or execute tools.
