---
title: "service_account_edit_key() | Cloud"
slug: /cloud-sdk/services/service_accounts/service_account_edit_key
sidebar_label: "service_account_edit_key()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update Service Account API Key (PATCH /v2/serviceAccounts/\\{serviceAccountId\\}/apiKeys/\\{apiKeyId\\}). | Cloud"
sidebar_position: 155
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# service_account_edit_key()

Update Service Account API Key (PATCH /v2/serviceAccounts/\{serviceAccountId\}/apiKeys/\{apiKeyId\}).

## Request syntax\{#request-syntax}

```python
service_account_edit_key(
    service_account_id: str,
    api_key_id: str,
    name: str | None = None,
    description: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/serviceAccounts/{serviceAccountId}/apiKeys/{apiKeyId}`

**PARAMETERS:**

- **service_account_id** (*str*) -

    **[REQUIRED]**
- **api_key_id** (*str*) -

    **[REQUIRED]**
- **name** (*str | None*) -
- **description** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
