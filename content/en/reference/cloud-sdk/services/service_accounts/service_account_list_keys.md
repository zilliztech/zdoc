---
title: "service_account_list_keys() | Cloud"
slug: /cloud-sdk/services/service_accounts/service_account_list_keys
sidebar_label: "service_account_list_keys()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Service Account API Keys (GET /v2/serviceAccounts/\\{serviceAccountId\\}/apiKeys). | Cloud"
sidebar_position: 159
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# service_account_list_keys()

List Service Account API Keys (GET /v2/serviceAccounts/\{serviceAccountId\}/apiKeys).

## Request syntax\{#request-syntax}

```python
service_account_list_keys(
    service_account_id: str,
    api_key_id: str | None = None,
    current_page: int | None = None,
    page_size: int | None = None,
    name: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/serviceAccounts/{serviceAccountId}/apiKeys`

**PARAMETERS:**

- **service_account_id** (*str*) -

    **[REQUIRED]**
- **api_key_id** (*str | None*) -
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -
- **name** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`apiKeys`, count=`count`

**RETURN TYPE:**

*Any*
