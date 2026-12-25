# Contact API Documentation

## 1. Contact Endpoints

---

### **Send a Message**
- **Endpoint:** `/contact`
- **Method:** `POST`
- **Protected:** No (5 messages per IP in 15 minutes)
- **Payload:**
    ```json
    {
      "name": "Rahim Uddin",
      "email": "rahim@example.com",
      "message": "I would like to report a mistake."
    }
    ```
- **Limits:** `name` 100, `email` 200 and `message` 5000 characters; all three are required.
- **Action:** Emails the message to `CONTACT_EMAIL` (or `AUTH_USER_EMAIL` when it is empty) with the sender as the reply address. Nothing is stored.
- **Response (200 OK):**
    ```json
    {
      "success": true,
      "message": "Message sent successfully",
      "data": null
    }
    ```
- **Errors:** `400` invalid payload, `429` too many messages, `503` the email could not be sent.
