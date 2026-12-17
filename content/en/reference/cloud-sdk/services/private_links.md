---
title: "private_links | Cloud"
slug: /cloud-sdk/services/private_links
sidebar_label: "private_links"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generated global control-plane operations for private_links. | Cloud"
sidebar_position: 12
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# private_links

Generated global control-plane operations for private_links.

## Client\{#client}
- Client: `GeneratedPrivateLinksClient` — `client.private_links`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `list_endpoint_services`\{#private_links-list_endpoint_services}

List Endpoint Services (GET /v2/privateEndpointServices).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/privateEndpointServices`

```python
list_endpoint_services(project_id: str | None = None, region_id: str | None = None, current_page: int | None = None, page_size: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`endpointServices`, count=`count`

**Iteration:** `iter_endpoint_services(...)` walks every page of this operation — see [`iter_endpoint_services`](#private_links-iter_endpoint_services).

### `iter_endpoint_services`\{#private_links-iter_endpoint_services}

Iterate all items from list_endpoint_services across pages.

```python
iter_endpoint_services(project_id: str | None = None, region_id: str | None = None, current_page: int | None = None, page_size: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |

### `add_endpoint_whitelist`\{#private_links-add_endpoint_whitelist}

Add PrivateLink Endpoint Whitelist (POST /v2/projects/\{projectId\}/privateEndpointWhitelist).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/privateEndpointWhitelist`

```python
add_endpoint_whitelist(project_id: str, region_id: str, outer_user_id: str, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
| `outer_user_id` | `str` | Yes |  |

### `list_endpoints`\{#private_links-list_endpoints}

List PrivateLink Endpoints (GET /v2/projects/\{projectId\}/privateEndpoints).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/projects/{projectId}/privateEndpoints`

```python
list_endpoints(project_id: str, current_page: int | None = None, page_size: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`endpoints`, count=`count`

**Iteration:** `iter_endpoints(...)` walks every page of this operation — see [`iter_endpoints`](#private_links-iter_endpoints).

### `iter_endpoints`\{#private_links-iter_endpoints}

Iterate all items from list_endpoints across pages.

```python
iter_endpoints(project_id: str, current_page: int | None = None, page_size: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |

### `create_endpoint`\{#private_links-create_endpoint}

Create PrivateLink Endpoint (POST /v2/projects/\{projectId\}/privateEndpoints).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/privateEndpoints`

```python
create_endpoint(project_id: str, region_id: str, endpoint_id: str, gcp_project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
| `endpoint_id` | `str` | Yes |  |
| `gcp_project_id` | `str \| None` |  | `None` |

### `delete_endpoint`\{#private_links-delete_endpoint}

Delete PrivateLink Endpoint (DELETE /v2/projects/\{projectId\}/privateEndpoints/\{endpointId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/projects/{projectId}/privateEndpoints/{endpointId}`

```python
delete_endpoint(project_id: str, endpoint_id: str, region_id: str, gcp_project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `endpoint_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
| `gcp_project_id` | `str \| None` |  | `None` |
