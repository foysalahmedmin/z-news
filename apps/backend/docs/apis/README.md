# API Documentation Index

This directory serves as the primary technical documentation for the Z-News project's RESTful APIs. It is organized by functional modules to ensure ease of navigation for both frontend developers and external integrators.

---

## 📂 Directory Structure

Each module has its own documentation file named `[module-name].md`:

- **[Auth Module](auth_apis/auth.md)**: Authentication, Social Login, and Postman Collection.
- **[User Module](user_apis/user.md)**: Profile management, Administrative controls, and Postman Collection.
- **[Contact Module](contact_apis/contact.md)**: Contact form messages to the newsroom, and Postman Collection.
- **[AI Setting Module](ai_setting_apis/ai_setting.md)**: Switch, schedule, limits and emergency stop of the AI news automation, and Postman Collection.
- **[AI Source Module](ai_source_apis/ai_source.md)**: News outlets, terms reviews and test fetches, and Postman Collection.
- **[AI Run Module](ai_run_apis/ai_run.md)**: Runs of the automation: follow, start and cancel, and Postman Collection.
- **[AI Command Module](ai_command_apis/ai_command.md)**: Result of work the AI worker was asked to do, and Postman Collection.
- **[AI Audit Log Module](ai_audit_log_apis/ai_audit_log.md)**: Who changed what in the AI news automation, and Postman Collection.
- **[catalog.md](catalog.md)**: AI models, prompt libraries, and categorization.
- **[payment.md](payment.md)**: Package subscriptions and wallet transactions.

---

## 🛠️ API Standards

1.  **Base URL:** `{{api_url}}/api/v1`
2.  **Versioning:** All endpoints are prefixed with `/v1`.
3.  **Authentication:** Bearer token must be included in the `Authorization` header for protected routes.
4.  **Response Format:**
    ```json
    {
      "success": true,
      "message": "Dynamic success message",
      "data": { ... },
      "meta": { "total": 0, "page": 1, "limit": 10 }
    }
    ```
5.  **Error Handling:** Standardized HTTP status codes (400, 401, 403, 404, 500) with descriptive error messages.
