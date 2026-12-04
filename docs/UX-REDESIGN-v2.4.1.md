# v2.4.1 UX Redesign

## Product decision

The default page is the restored full teaching-demo interface from the earlier version. It is not wrapped in a separate iframe portal. The home screen is the experiment index; the concept library is an independent page.

## Navigation

- Teaching Lab (default)
- Prompt & Token
- Transformer
- RAG pipeline
- Agent evolution
- Inference engineering
- AI evolution map
- Concept Library

## Demo-page rule

Demo pages show only what is needed to operate and observe an experiment:

- Input and parameter controls
- Animated process / flow diagram
- Intermediate values, matrices, scores and traces
- Output and reset / next-step controls
- Clickable technical terms

Long definitions, analogies, misconceptions and technical histories are kept in the separate Concept Library.

## Concept linking

A shared registry in `app.js` contains concept definitions and aliases. Static and dynamic text nodes in the demo area are scanned and known technical terms become keyboard-accessible links. Explicit `data-concept` controls remain supported. The scanner skips code, inputs, buttons, token chips, matrix cells, and the knowledge detail area to avoid interfering with controls.

## Offline teaching boundary

All values remain predefined / deterministic teaching simulations. No real model is executed and no model weights are downloaded.
