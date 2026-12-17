---
title: "storage_integrations | Cloud"
slug: /cloud-sdk/services/storage_integrations
sidebar_label: "storage_integrations"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generated global control-plane operations for storage_integrations. | Cloud"
sidebar_position: 16
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# storage_integrations

Generated global control-plane operations for storage_integrations.

## Client\{#client}
- Client: `GeneratedStorageIntegrationsClient` — `client.storage_integrations`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `list_storage_integrations`\{#storage_integrations-list_storage_integrations}

List Storage Integrations (GET /v2/storageIntegrations).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/storageIntegrations`

```python
list_storage_integrations(project_id: str | None = None, current_page: int | None = None, page_size: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`storageIntegrations`, count=`count`

**Iteration:** `iter_storage_integrations(...)` walks every page of this operation — see [`iter_storage_integrations`](#storage_integrations-iter_storage_integrations).

### `iter_storage_integrations`\{#storage_integrations-iter_storage_integrations}

Iterate all items from list_storage_integrations across pages.

```python
iter_storage_integrations(project_id: str | None = None, current_page: int | None = None, page_size: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |

### `create_storage_integration`\{#storage_integrations-create_storage_integration}

Create Storage Integration (POST /v2/storageIntegrations).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/storageIntegrations`

```python
create_storage_integration(name: str, bucket_name: str, project_id: str | None = None, description: str | None = None, region_id: str | None = None, external_cred: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `name` | `str` | Yes |  |
| `bucket_name` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `external_cred` | `Mapping[str, Any] \| None` |  | `None` |

### `generate_authorization_materials`\{#storage_integrations-generate_authorization_materials}

Generate Storage Integration Authorization Materials (POST /v2/storageIntegrations/authorizationMaterials).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/storageIntegrations/authorizationMaterials`

```python
generate_authorization_materials(project_id: str, region_id: str, bucket_name: str, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
| `bucket_name` | `str` | Yes |  |

### `validate_storage_integration`\{#storage_integrations-validate_storage_integration}

Validate Storage Integration (POST /v2/storageIntegrations/validate).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/storageIntegrations/validate`

```python
validate_storage_integration(project_id: str, region_id: str, bucket_name: str, external_cred: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
| `bucket_name` | `str` | Yes |  |
| `external_cred` | `Mapping[str, Any] \| None` |  | `None` |

### `delete_storage_integration`\{#storage_integrations-delete_storage_integration}

Delete Storage Integration (DELETE /v2/storageIntegrations/\{integrationId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/storageIntegrations/{integrationId}`

```python
delete_storage_integration(integration_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `integration_id` | `str` | Yes |  |

### `describe_storage_integration`\{#storage_integrations-describe_storage_integration}

Describe Storage Integration (GET /v2/storageIntegrations/\{integrationId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/storageIntegrations/{integrationId}`

```python
describe_storage_integration(integration_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `integration_id` | `str` | Yes |  |
