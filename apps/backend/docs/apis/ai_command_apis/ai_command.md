# AI Command API Documentation

A command is work the admin panel asks the AI worker to do. Test fetches of a source are commands; see [AI Source](../ai_source_apis/ai_source.md) for creating one. Commands are kept for 30 days.

## 1. AI Command Endpoints

---

### **Get a Command**
- **Endpoint:** `/ai-command/:id`
- **Method:** `GET`
- **Protected:** Yes (`super-admin`, `admin`, `editor`)
- **Usage:** Ask again every one or two seconds until `status` is `done`, `failed` or `expired`.
- **Response (200 OK):**
    ```json
    {
      "success": true,
      "message": "Command retrieved successfully",
      "data": {
        "_id": "6b2e2c0f1e672b3dbd372b10",
        "type": "source.test",
        "status": "done",
        "result": {
          "found": 10,
          "errors": [],
          "items": [
            {
              "url": "https://example.com/news/bridge-opens",
              "article": {
                "title": "The new bridge opens on Friday",
                "lede": "Traffic starts in the evening.",
                "word_count": 412,
                "language": "en",
                "published_at": "2026-12-25T06:10:00.000Z",
                "content_kind": "article",
                "content_status": "full",
                "extraction_method": "readability"
              }
            }
          ]
        }
      }
    }
    ```

| Status | Meaning |
|---|---|
| `pending` | Waiting for the worker |
| `claimed` | The worker is on it |
| `done` | `result` is there. An item has either `article` or `error` |
| `failed` | `error` says why |
| `expired` | No worker took it in time |

- **Notes:** `found` counts all articles the outlet lists; `items` holds at most five of them.
- **Errors:** `404` no such command.
