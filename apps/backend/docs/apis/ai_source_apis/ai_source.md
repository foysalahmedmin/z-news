# AI Source API Documentation

The news outlets the collector reads. A new source is switched off. It can be switched on after someone has recorded a review of the outlet's terms.

## 1. Read Endpoints

---

### **List the Sources**
- **Endpoint:** `/ai-source`
- **Method:** `GET`
- **Protected:** Yes (`super-admin`, `admin`, `editor`)
- **Query:** `search` (name, host), `is_enabled`, `health_status` (`unchecked`, `ok`, `degraded`, `failing`, `blocked`), `is_deleted=true` for the recycle bin, `sort` (`name`, `priority`, `created_at`; `-` in front for descending), `page`, `limit`
- **Response (200 OK):**
    ```json
    {
      "success": true,
      "message": "Sources retrieved successfully",
      "data": [
        {
          "_id": "6b2e2abf1e672b3dbd372977",
          "name": "Example News",
          "homepage_url": "https://example.com/",
          "host": "example.com",
          "feed_urls": ["https://example.com/rss.xml"],
          "sitemap_urls": [],
          "listing_urls": [],
          "allowed_hosts": ["example.com"],
          "live_url_patterns": [],
          "priority": 3,
          "schedule_slots": [],
          "max_items_per_run": 20,
          "max_items_per_day": null,
          "terms_reviewed": {
            "by": "6b2def54661a0d9542cbe380",
            "at": "2026-12-25T08:35:11.310Z",
            "note": "Feeds may be read, texts stay internal"
          },
          "is_enabled": true,
          "paused_until": null,
          "health": {
            "status": "ok",
            "consecutive_failures": 0,
            "consecutive_denials": 0,
            "last_success_at": "2026-12-25T08:36:14.677Z",
            "last_new_item_at": "2026-12-25T08:36:14.677Z"
          },
          "is_deleted": false
        }
      ],
      "meta": {
        "total": 1,
        "page": 1,
        "limit": 10,
        "total_pages": 1,
        "statistics": { "enabled": 1, "in_trouble": 0 }
      }
    }
    ```

---

### **Get One Source**
- **Endpoint:** `/ai-source/:id`
- **Method:** `GET`
- **Protected:** Yes (`super-admin`, `admin`, `editor`)
- **Response (200 OK):** one source as above; `terms_reviewed.by` holds the name of the reviewer.
- **Errors:** `404` no such source.

---

## 2. Write Endpoints

All of them are for `super-admin` and `admin` and are recorded in the audit log.

---

### **Create a Source**
- **Endpoint:** `/ai-source`
- **Method:** `POST`
- **Payload:** `name`, `homepage_url` and at least one feed, sitemap or listing page are required.
    ```json
    {
      "name": "Example News",
      "homepage_url": "https://example.com/",
      "feed_urls": ["https://example.com/rss.xml"],
      "priority": 3,
      "max_items_per_run": 20
    }
    ```

| Field | Allowed | Meaning |
|---|---|---|
| `feed_urls`, `sitemap_urls`, `listing_urls` | up to 20 each | Feeds are read first. Sitemaps are used when no feed can be read, listing pages when no sitemap can |
| `allowed_hosts` | up to 20 host names | Articles on other hosts are ignored. Default: the homepage's host |
| `selectors` | `link`, `title`, `content`, `published_at` (CSS), `exclude` (up to 20) | For outlets the automatic reading does not handle well. Saved as a whole |
| `live_url_patterns` | up to 20 texts | An address with one of them is a live page |
| `priority` | 1 to 5, default 3 | 1 is the most important; those are fetched first |
| `schedule_slots` | up to 24 `HH:mm` | Runs that take this source. Empty means all, and so does a list with no time that is in the schedule |
| `max_items_per_run` | 1 to 100, default 20 | New articles per run |
| `max_items_per_day` | 1 to 1000 or `null` | New articles per day, `null` for no limit |

- **Response (201 Created):** the source.
- **Errors:** `400` invalid payload, no address, or a source for this host exists.

---

### **Update a Source**
- **Endpoint:** `/ai-source/:id`
- **Method:** `PATCH`
- **Payload:** any field from **Create a Source**, plus `is_enabled` and `paused_until` (date or `null`).
- **Notes:** A homepage on another host is another outlet: the terms review is cleared and the source is switched off.
- **Response (200 OK):** the source.
- **Errors:** `400` invalid payload, switching on without a terms review, or a source for this host exists; `404` no such source.

---

### **Record a Terms Review**
- **Endpoint:** `/ai-source/:id/terms`
- **Method:** `POST`
- **Payload:** `{ "note": "Feeds may be read, texts stay internal" }` (5 to 1000 characters)
- **Action:** Saves who read the outlet's terms and when. A `blocked` source is fetched again after this.
- **Response (200 OK):** the source.

---

### **Delete, Restore, Delete for Good**
- `DELETE /ai-source/:id` moves the source to the recycle bin and switches it off.
- `POST /ai-source/:id/restore` brings it back, switched off. `400` when another source has taken its host.
- `DELETE /ai-source/:id/permanent` removes a source that is in the recycle bin.

---

## 3. Test Fetch

Both endpoints are for `super-admin` and `admin`, with 30 requests per IP in 15 minutes. The worker does the fetch, stores nothing and is done within 45 seconds.

---

### **Test Settings Before Saving**
- **Endpoint:** `/ai-source/test`
- **Method:** `POST`
- **Payload:** `homepage_url`, the three address lists, `allowed_hosts`, `selectors` and `live_url_patterns` as in **Create a Source**.

### **Test a Saved Source**
- **Endpoint:** `/ai-source/:id/test`
- **Method:** `POST`

- **Response of both (202 Accepted):**
    ```json
    {
      "success": true,
      "message": "Test fetch requested",
      "data": { "command_id": "6b2e2c0f1e672b3dbd372b10" }
    }
    ```
- **Next step:** read the result with [`GET /ai-command/:id`](../ai_command_apis/ai_command.md).
- **Errors:** `429` too many test fetches, `503` the AI worker is not running.
