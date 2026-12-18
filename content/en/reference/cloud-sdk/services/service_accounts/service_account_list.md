---
title: "service_account_list() | Cloud"
slug: /cloud-sdk/services/service_accounts/service_account_list
sidebar_label: "service_account_list()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Service Accounts (GET /v2/serviceAccounts). | Cloud"
sidebar_position: 158
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# service_account_list()

List Service Accounts (GET /v2/serviceAccounts).

## Request syntax\{#request-syntax}

```python
service_account_list(
    service_account_id: str | None = None,
    project_id: str | None = None,
    status: str | None = None,
    current_page: int | None = None,
    page_size: int | None = None,
    name: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/serviceAccounts`

**PARAMETERS:**

- **service_account_id** (*str | None*) -
- **project_id** (*str | None*) -
- **status** (*str | None*) -
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -
- **name** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`serviceAccounts`, count=`count`

**RETURN TYPE:**

*Any*
