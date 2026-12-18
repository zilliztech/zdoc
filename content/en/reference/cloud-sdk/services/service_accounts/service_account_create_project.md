---
title: "service_account_create_project() | Cloud"
slug: /cloud-sdk/services/service_accounts/service_account_create_project
sidebar_label: "service_account_create_project()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Project Service Account (POST /v2/project/\\{projectId\\}/serviceAccounts). | Cloud"
sidebar_position: 151
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# service_account_create_project()

Create Project Service Account (POST /v2/project/\{projectId\}/serviceAccounts).

## Request syntax\{#request-syntax}

```python
service_account_create_project(
    project_id: str,
    name: str,
    description: str | None = None,
    project_role_ids: list[str] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/project/{projectId}/serviceAccounts`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **name** (*str*) -

    **[REQUIRED]**
- **description** (*str | None*) -
- **project_role_ids** (*list[str] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
