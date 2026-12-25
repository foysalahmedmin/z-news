# AI Setting API Documentation

The switch, the schedule and the limits of the AI news automation. There is one settings document. The worker reads it every few seconds; a run keeps the settings it started with.

## 1. AI Setting Endpoints

---

### **Get the Settings**
- **Endpoint:** `/ai-setting`
- **Method:** `GET`
- **Protected:** Yes (`super-admin`, `admin`, `editor`)
- **Response (200 OK):**
    ```json
    {
      "success": true,
      "message": "AI settings retrieved successfully",
      "data": {
        "key": "global",
        "version": 3,
        "enabled": true,
        "stop_requested_at": null,
        "schedule": {
          "timezone": "Asia/Dhaka",
          "times": ["00:00", "12:00"],
          "grace_minutes": 30,
          "min_gap_minutes": 60
        },
        "collector": {
          "enabled": true,
          "window_hours": 24,
          "max_parallel_hosts": 5,
          "min_request_gap_ms": 2000
        },
        "limits": { "run_now_per_hour": 4 },
        "worker": {
          "is_online": true,
          "heartbeat_at": "2026-12-25T08:38:53.131Z",
          "instance": "ai-worker:1"
        },
        "next_runs": ["2026-12-25T18:00:00.000Z", "2026-12-26T06:00:00.000Z"]
      }
    }
    ```
- **Notes:** `worker.is_online` is false when the last heartbeat is older than 60 seconds. `next_runs` holds the next five runs and is empty while the automation is off.

---

### **Update the Settings**
- **Endpoint:** `/ai-setting`
- **Method:** `PATCH`
- **Protected:** Yes (`super-admin`, `admin`)
- **Payload:** only the fields to change, plus an optional `reason` for the audit log.
    ```json
    {
      "enabled": true,
      "schedule": { "times": ["06:00", "18:00"] },
      "reason": "Two runs a day are enough"
    }
    ```

| Field | Allowed | Meaning |
|---|---|---|
| `enabled` | boolean | The main switch. Times that passed while it was off do not start a run |
| `schedule.timezone` | IANA name | Time zone of `times` |
| `schedule.times` | up to 24 different `HH:mm` | Daily start times |
| `schedule.grace_minutes` | 1 to 720 | A run that cannot start within this time is recorded as `missed` |
| `schedule.min_gap_minutes` | 15 to 1440 | Smallest distance between two times |
| `collector.enabled` | boolean | Whether a run fetches the sources |
| `collector.window_hours` | 1 to 168 | Older articles are left out |
| `collector.max_parallel_hosts` | 1 to 20 | Outlets fetched at the same time |
| `collector.min_request_gap_ms` | 1000 to 60000 | Pause between two requests to one outlet |
| `limits.run_now_per_hour` | 0 to 60 | Runs that can be started by hand in an hour |

- **Response (200 OK):** the settings as in **Get the Settings**.
- **Errors:** `400` invalid value, two times closer than `min_gap_minutes`, or a grace time that is not shorter than that gap; `409` someone else changed the settings in the meantime.

---

### **Emergency Stop**
- **Endpoint:** `/ai-setting/stop`
- **Method:** `POST`
- **Protected:** Yes (`super-admin`, `admin`)
- **Payload:** `{ "reason": "An outlet complained" }` (optional)
- **Action:** Switches the automation off, cancels the running run within seconds and closes the queued ones as `skipped`. It stays off until someone sets `enabled` to true.
- **Response (200 OK):** the settings as in **Get the Settings**.
