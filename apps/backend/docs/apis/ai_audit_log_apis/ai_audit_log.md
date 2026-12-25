# AI Audit Log API Documentation

Who changed what in the AI news automation. Entries are written by the server and cannot be changed or deleted through the API.

## 1. AI Audit Log Endpoints

---

### **List the Entries**
- **Endpoint:** `/ai-audit-log`
- **Method:** `GET`
- **Protected:** Yes (`super-admin`, `admin`)
- **Query:** `entity_type` (`ai-setting`, `ai-source`, `ai-run`), `entity_id`, `actor` (user id), `action`, `from`, `to` (dates), `page`, `limit`. Newest first.
- **Response (200 OK):**
    ```json
    {
      "success": true,
      "message": "Audit log retrieved successfully",
      "data": [
        {
          "_id": "6b2e2aff1e672b3dbd372a19",
          "actor": {
            "_id": "6b2def54661a0d9542cbe380",
            "name": "Admin",
            "email": "admin@example.com"
          },
          "actor_role": "admin",
          "action": "ai-setting.update",
          "entity_type": "ai-setting",
          "entity_id": "global",
          "changes": [
            {
              "field": "schedule.times",
              "before": ["00:00", "12:00"],
              "after": ["06:00", "18:00"]
            }
          ],
          "reason": "Two runs a day are enough",
          "ip": "203.0.113.7",
          "created_at": "2026-12-25T08:36:15.303Z"
        }
      ],
      "meta": { "total": 1, "page": 1, "limit": 10, "total_pages": 1 }
    }
    ```
- **Actions:** `ai-setting.update`, `ai-setting.stop`, `ai-source.create`, `ai-source.update`, `ai-source.review-terms`, `ai-source.delete`, `ai-source.restore`, `ai-source.delete-permanent`, `ai-run.start`, `ai-run.cancel`
