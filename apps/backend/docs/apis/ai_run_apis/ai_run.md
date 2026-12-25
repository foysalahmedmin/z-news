# AI Run API Documentation

A run fetches the sources once. Runs start at the times of the schedule or by hand. One run works at a time; the others wait in the queue. Runs are kept for 180 days.

| Status | Meaning |
|---|---|
| `queued` | Waiting for the worker |
| `running` | The worker is on it |
| `completed` | Every source was fetched |
| `partial` | At least one source failed, the rest was fetched |
| `failed` | No source could be read or the run broke off, see `error` |
| `cancelled` | Stopped by a person |
| `missed` | It could not start within the grace time |
| `skipped` | The automation was switched off before it started |

## 1. AI Run Endpoints

---

### **List the Runs**
- **Endpoint:** `/ai-run`
- **Method:** `GET`
- **Protected:** Yes (`super-admin`, `admin`, `editor`)
- **Query:** `status`, `trigger` (`schedule`, `manual`), `day_key` (`2026-12-25`), `sort` (`scheduled_at`, `created_at`), `page`, `limit`
- **Response (200 OK):**
    ```json
    {
      "success": true,
      "message": "Runs retrieved successfully",
      "data": [
        {
          "_id": "6b2e278bd9eda3886a78d03f",
          "slot_key": "manual:6b2e278bd9eda3886a78d03f",
          "day_key": "2026-12-25",
          "scheduled_at": "2026-12-25T08:21:31.374Z",
          "trigger": "manual",
          "triggered_by": { "_id": "6b2def54661a0d9542cbe380", "name": "Admin" },
          "status": "partial",
          "stage": null,
          "resumes": 0,
          "started_at": "2026-12-25T08:21:34.876Z",
          "finished_at": "2026-12-25T08:25:44.852Z",
          "sources": [
            {
              "source": "6b2e2691059a0ba91b09647b",
              "name": "Example News",
              "status": "ok",
              "found": 12,
              "added": 11,
              "partial": 1,
              "duplicates": 8,
              "failed": 1,
              "duration_ms": 23163
            }
          ]
        }
      ],
      "meta": { "total": 1, "page": 1, "limit": 10, "total_pages": 1 }
    }
    ```
- **Notes:** In `sources`, `found` counts the new articles the outlet lists, `added` those that were stored, `partial` the stored ones without a full text, `duplicates` the ones stored before and `failed` the pages that could not be read. `resumes` counts how often another worker had to take the run over.

---

### **Get One Run**
- **Endpoint:** `/ai-run/:id`
- **Method:** `GET`
- **Protected:** Yes (`super-admin`, `admin`, `editor`)
- **Response (200 OK):** the run as above with `log` (`at`, `level`, `message`) and `settings`, the copy it was started with.
- **Errors:** `404` no such run.

---

### **Start a Run**
- **Endpoint:** `/ai-run`
- **Method:** `POST`
- **Protected:** Yes (`super-admin`, `admin`)
- **Payload:** none
- **Response (202 Accepted):** the queued run. The worker takes it within a few seconds when no other run is working.
- **Errors:** `409` the automation is switched off, `429` more than `limits.run_now_per_hour` runs in the last hour, `503` the AI worker is not running.

---

### **Cancel a Run**
- **Endpoint:** `/ai-run/:id/cancel`
- **Method:** `POST`
- **Protected:** Yes (`super-admin`, `admin`)
- **Payload:** none
- **Action:** A queued run is closed at once. A running one stops within seconds; what it has stored stays.
- **Response (202 Accepted):** the run, with `cancel_requested_at` while it is still stopping.
- **Errors:** `404` no such run, `409` the run has already ended.
