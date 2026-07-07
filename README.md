# Chat WTP — FAQ + Asistente IA para WordPress

Chatbot con dos modos: **preguntas frecuentes** (respuestas instantáneas desde JSON) y **asistente IA** (streaming con Ollama local).

## Stack

| Capa | Tecnología |
|------|------------|
| Frontend | Vanilla TypeScript → JS (WordPress plugin) |
| Backend | Fastify + `@fastify/cors` + `@fastify/rate-limit` |
| IA | Vercel AI SDK + Ollama (`llama3.1` o `mistral`) |
| FAQ | `backend/data/faq.json` |

## Requisitos

- Node.js >= 20
- [Ollama](https://ollama.com/) instalado y corriendo
- WordPress (local o remoto)

## Setup rápido

### 1. Ollama

```bash
ollama pull llama3.1
ollama serve   # si no corre como servicio
```

### 2. Backend

```bash
cd chat-wtp
cp .env.example .env
npm run install:all
npm run dev:backend
```

El API queda en `http://localhost:3001`. Verifica con:

```bash
curl http://localhost:3001/health
```

### 3. Widget

```bash
npm run build:widget
cp wordpress/widget/dist/chat-widget.js wordpress/plugin/assets/
```

> Crea la carpeta `assets/` si no existe: `mkdir -p wordpress/plugin/assets`

### 4. WordPress

Copia o enlaza el plugin en tu instalación WP:

```bash
ln -s /ruta/a/chat-wtp/wordpress/plugin /ruta/a/wp-content/plugins/chat-wtp
```

1. Activa **Chat WTP** en Plugins.
2. Ve a **Ajustes → Chat WTP** y configura la URL del API (`http://localhost:3001`).
3. El widget flotante aparece automáticamente en el footer. También puedes usar el shortcode `[chat_wtp]`.

### 5. CORS

Agrega el dominio de tu WordPress en `.env`:

```
ALLOWED_ORIGINS=http://headless.local,http://localhost:8080
```

## API

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/health` | Estado del API y Ollama |
| GET | `/faq` | Lista de preguntas FAQ |
| POST | `/faq/answer` | Respuesta por `{ "id": "..." }` |
| POST | `/chat` | Chat streaming SSE `{ "messages": [...] }` |

## Editar FAQs

Edita [`backend/data/faq.json`](backend/data/faq.json). Los cambios se reflejan al instante (sin reiniciar el servidor).

```json
{
  "id": "mi-pregunta",
  "question": "¿Texto visible en el chip?",
  "answer": "Respuesta que verá el usuario."
}
```

## Desarrollo

```bash
# Backend con hot reload
npm run dev:backend

# Widget con watch
cd wordpress/widget && npm run dev
```

## Fase 2 — RAG con LanceDB

El archivo [`docker-compose.yml`](docker-compose.yml) incluye un stub comentado para LanceDB. Cuando quieras RAG:

1. Descomenta el servicio LanceDB en `docker-compose.yml`.
2. Implementa ingestión en `backend/src/rag/` (scrape WP REST API o markdown).
3. Usa embeddings `nomic-embed-text` vía Ollama.
4. Inyecta contexto recuperado en el system prompt del asistente.

## Estructura

```
chat-wtp/
├── backend/           # Fastify API
├── wordpress/
│   ├── plugin/        # Plugin WP
│   └── widget/        # TS → chat-widget.js
├── .env.example
└── docker-compose.yml # stub LanceDB fase 2
```

## Troubleshooting

| Problema | Solución |
|----------|----------|
| `503 Ollama is not available` | Ejecuta `ollama serve` y `ollama pull llama3.1` |
| CORS error en browser | Agrega tu dominio WP a `ALLOWED_ORIGINS` |
| Widget no aparece | Verifica que `assets/chat-widget.js` exista en el plugin |
| Respuestas lentas | Usa un modelo más pequeño (`mistral`) o hardware con más RAM |
