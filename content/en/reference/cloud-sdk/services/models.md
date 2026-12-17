---
title: "models | Cloud"
slug: /cloud-sdk/services/models
sidebar_label: "models"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Unified Model Gateway data-plane (`/v2/model`) and regional control-plane (`/v2/models`) client. | Cloud"
sidebar_position: 22
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# models

Unified Model Gateway data-plane (`/v2/model`) and regional control-plane (`/v2/models`) client.

## Client\{#client}
- Client: `ModelsClient` — `client.models`
- Data plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `models` — `ModelsClient`\{#section-models}

#### `trust_identity`\{#models-trust_identity}

Read cross-cloud IAM/OIDC trust identity and outbound NAT EIPs (`GET /v2/models/trust-identity`).

```python
trust_identity(project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `probe`\{#models-probe}

Probe connectivity and capability for an upstream model credential or endpoint (`POST /v2/models/probe`).

```python
probe(capability: str, provider: str, upstream_model: str, mode: str | None = None, credential_id: str | None = None, auth_type: str | None = None, auth_config: Mapping[str, Any] | None = None, api_key: str | None = None, endpoint_url: str | None = None, vendor_region: str | None = None, dimension: int | None = None, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `capability` | `str` | Yes |  |
| `provider` | `str` | Yes |  |
| `upstream_model` | `str` | Yes |  |
| `mode` | `str \| None` |  | `None` |
| `credential_id` | `str \| None` |  | `None` |
| `auth_type` | `str \| None` |  | `None` |
| `auth_config` | `Mapping[str, Any] \| None` |  | `None` |
| `api_key` | `str \| None` |  | `None` |
| `endpoint_url` | `str \| None` |  | `None` |
| `vendor_region` | `str \| None` |  | `None` |
| `dimension` | `int \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `discover`\{#models-discover}

Discover callable upstream models using a saved credential or connection target (`POST /v2/models/discover`).

```python
discover(provider: str, mode: str | None = None, credential_id: str | None = None, auth_type: str | None = None, auth_config: Mapping[str, Any] | None = None, api_key: str | None = None, endpoint_url: str | None = None, vendor_region: str | None = None, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `provider` | `str` | Yes |  |
| `mode` | `str \| None` |  | `None` |
| `credential_id` | `str \| None` |  | `None` |
| `auth_type` | `str \| None` |  | `None` |
| `auth_config` | `Mapping[str, Any] \| None` |  | `None` |
| `api_key` | `str \| None` |  | `None` |
| `endpoint_url` | `str \| None` |  | `None` |
| `vendor_region` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `usage`\{#models-usage}

Read aggregated Model Gateway token and request usage (`GET /v2/models/usage`).

```python
usage(range: str | None = None, start_time: str | None = None, end_time: str | None = None, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `range` | `str \| None` |  | `None` |
| `start_time` | `str \| None` |  | `None` |
| `end_time` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `list`\{#models-list}

List callable models on the project data plane (`GET /v2/model/models`).

```python
list(timeout: float | tuple[float, float] | None = None, headers: Mapping[str, str] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `headers` | `Mapping[str, str] \| None` |  | `None` |

#### `embed`\{#models-embed}

Generate text embeddings via the Unified Model Gateway (`POST /v2/model/embeddings`).

```python
embed(texts: str | Sequence[str], model: str, encoding_format: str | None = None, dimensions: int | None = None, input_type: str | None = None, extra_body: Mapping[str, Any] | None = None, timeout: float | tuple[float, float] | None = None, headers: Mapping[str, str] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `texts` | `str \| Sequence[str]` | Yes |  |
| `model` | `str` | Yes |  |
| `encoding_format` | `str \| None` |  | `None` |
| `dimensions` | `int \| None` |  | `None` |
| `input_type` | `str \| None` |  | `None` |
| `headers` | `Mapping[str, str] \| None` |  | `None` |

#### `rerank`\{#models-rerank}

Rerank candidate documents via the Unified Model Gateway (`POST /v2/model/rerank`).

```python
rerank(query: str, documents: Sequence[str | Mapping[str, Any]], model: str, top_n: int | None = None, return_documents: bool | None = None, extra_body: Mapping[str, Any] | None = None, timeout: float | tuple[float, float] | None = None, headers: Mapping[str, str] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `query` | `str` | Yes |  |
| `documents` | `Sequence[str \| Mapping[str, Any]]` | Yes |  |
| `model` | `str` | Yes |  |
| `top_n` | `int \| None` |  | `None` |
| `return_documents` | `bool \| None` |  | `None` |
| `headers` | `Mapping[str, str] \| None` |  | `None` |

#### `chat`\{#models-chat}

Create a chat completion via the Unified Model Gateway (`POST /v2/model/chat/completions`).

```python
chat(messages: Sequence[Mapping[str, Any]], model: str, temperature: float | None = None, max_tokens: int | None = None, stream: bool = False, extra_body: Mapping[str, Any] | None = None, timeout: float | tuple[float, float] | None = None, headers: Mapping[str, str] | None = None) -> dict[str, Any] | Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `messages` | `Sequence[Mapping[str, Any]]` | Yes |  |
| `model` | `str` | Yes |  |
| `temperature` | `float \| None` |  | `None` |
| `max_tokens` | `int \| None` |  | `None` |
| `headers` | `Mapping[str, str] \| None` |  | `None` |

### `models.gateway` — `GeneratedModelGatewayClient`\{#section-models-gateway}

#### `list_model_credentials`\{#models-gateway-list_model_credentials}

List project-scoped model credentials in a region (GET /v2/models/credentials).

RESTful API operation: `GET /v2/models/credentials`

```python
list_model_credentials(project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `create_model_credential`\{#models-gateway-create_model_credential}

Create a project-scoped model credential in a region (POST /v2/models/credentials).

RESTful API operation: `POST /v2/models/credentials`

```python
create_model_credential(project_id: str | None = None, region_id: str | None = None, name: str | None = None, provider: str | None = None, auth_type: str | None = None, auth_config: Mapping[str, Any] | None = None, api_key: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |
| `provider` | `str \| None` |  | `None` |
| `auth_type` | `str \| None` |  | `None` |
| `auth_config` | `Mapping[str, Any] \| None` |  | `None` |
| `api_key` | `str \| None` |  | `None` |

#### `delete_model_credential`\{#models-gateway-delete_model_credential}

Delete an unreferenced project-scoped model credential in a region (DELETE /v2/models/credentials/\{credentialId\}).

RESTful API operation: `DELETE /v2/models/credentials/{credentialId}`

```python
delete_model_credential(credential_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `credential_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `update_model_credential`\{#models-gateway-update_model_credential}

Update or rotate a project-scoped model credential in a region (PATCH /v2/models/credentials/\{credentialId\}).

RESTful API operation: `PATCH /v2/models/credentials/{credentialId}`

```python
update_model_credential(credential_id: str, project_id: str | None = None, region_id: str | None = None, name: str | None = None, auth_config: Mapping[str, Any] | None = None, api_key: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `credential_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |
| `auth_config` | `Mapping[str, Any] \| None` |  | `None` |
| `api_key` | `str \| None` |  | `None` |

#### `discover_model_endpoints`\{#models-gateway-discover_model_endpoints}

Discover callable upstream models using a saved credential or connection target (POST /v2/models/discover).

RESTful API operation: `POST /v2/models/discover`

```python
discover_model_endpoints(project_id: str | None = None, region_id: str | None = None, mode: str | None = None, provider: str | None = None, credential_id: str | None = None, auth_type: str | None = None, auth_config: Mapping[str, Any] | None = None, api_key: str | None = None, endpoint_url: str | None = None, vendor_region: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `mode` | `str \| None` |  | `None` |
| `provider` | `str \| None` |  | `None` |
| `credential_id` | `str \| None` |  | `None` |
| `auth_type` | `str \| None` |  | `None` |
| `auth_config` | `Mapping[str, Any] \| None` |  | `None` |
| `api_key` | `str \| None` |  | `None` |
| `endpoint_url` | `str \| None` |  | `None` |
| `vendor_region` | `str \| None` |  | `None` |

#### `list_model_endpoints`\{#models-gateway-list_model_endpoints}

List active Zilliz Proxy platform models and project model endpoints in a region (GET /v2/models/endpoints).

RESTful API operation: `GET /v2/models/endpoints`

```python
list_model_endpoints(project_id: str | None = None, region_id: str | None = None, capability: str | None = None, mode: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `capability` | `str \| None` |  | `None` |
| `mode` | `str \| None` |  | `None` |

#### `create_model_endpoint`\{#models-gateway-create_model_endpoint}

Create a project-scoped OWN_KEY or OWN_MODEL endpoint in a region (POST /v2/models/endpoints).

RESTful API operation: `POST /v2/models/endpoints`

```python
create_model_endpoint(project_id: str | None = None, region_id: str | None = None, model_name: str | None = None, mode: str | None = None, capability: str | None = None, provider: str | None = None, upstream_model: str | None = None, credential_id: str | None = None, endpoint_url: str | None = None, vendor_region: str | None = None, exposure: str | None = None, rpm_limit: int | None = None, tpm_limit: int | None = None, tags: list[str] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `model_name` | `str \| None` |  | `None` |
| `mode` | `str \| None` |  | `None` |
| `capability` | `str \| None` |  | `None` |
| `provider` | `str \| None` |  | `None` |
| `upstream_model` | `str \| None` |  | `None` |
| `credential_id` | `str \| None` |  | `None` |
| `endpoint_url` | `str \| None` |  | `None` |
| `vendor_region` | `str \| None` |  | `None` |
| `exposure` | `str \| None` |  | `None` |
| `rpm_limit` | `int \| None` |  | `None` |
| `tpm_limit` | `int \| None` |  | `None` |
| `tags` | `list[str] \| None` |  | `None` |

#### `delete_model_endpoint`\{#models-gateway-delete_model_endpoint}

Delete a project-scoped model endpoint in a region (DELETE /v2/models/endpoints/\{endpointId\}).

RESTful API operation: `DELETE /v2/models/endpoints/{endpointId}`

```python
delete_model_endpoint(endpoint_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `endpoint_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `get_model_endpoint`\{#models-gateway-get_model_endpoint}

Read a model endpoint by ID in a region (GET /v2/models/endpoints/\{endpointId\}).

RESTful API operation: `GET /v2/models/endpoints/{endpointId}`

```python
get_model_endpoint(endpoint_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `endpoint_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `update_model_endpoint`\{#models-gateway-update_model_endpoint}

Update a project-scoped model endpoint in a region (PATCH /v2/models/endpoints/\{endpointId\}).

RESTful API operation: `PATCH /v2/models/endpoints/{endpointId}`

```python
update_model_endpoint(endpoint_id: str, project_id: str | None = None, region_id: str | None = None, upstream_model: str | None = None, credential_id: str | None = None, endpoint_url: str | None = None, vendor_region: str | None = None, exposure: str | None = None, status: str | None = None, rpm_limit: int | None = None, tpm_limit: int | None = None, tags: list[str] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `endpoint_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `upstream_model` | `str \| None` |  | `None` |
| `credential_id` | `str \| None` |  | `None` |
| `endpoint_url` | `str \| None` |  | `None` |
| `vendor_region` | `str \| None` |  | `None` |
| `exposure` | `str \| None` |  | `None` |
| `status` | `str \| None` |  | `None` |
| `rpm_limit` | `int \| None` |  | `None` |
| `tpm_limit` | `int \| None` |  | `None` |
| `tags` | `list[str] \| None` |  | `None` |

#### `probe_model_endpoint`\{#models-gateway-probe_model_endpoint}

Probe connectivity and capability for an upstream model credential or endpoint (POST /v2/models/probe).

RESTful API operation: `POST /v2/models/probe`

```python
probe_model_endpoint(project_id: str | None = None, region_id: str | None = None, mode: str | None = None, capability: str | None = None, provider: str | None = None, upstream_model: str | None = None, credential_id: str | None = None, auth_type: str | None = None, auth_config: Mapping[str, Any] | None = None, api_key: str | None = None, endpoint_url: str | None = None, vendor_region: str | None = None, dimension: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `mode` | `str \| None` |  | `None` |
| `capability` | `str \| None` |  | `None` |
| `provider` | `str \| None` |  | `None` |
| `upstream_model` | `str \| None` |  | `None` |
| `credential_id` | `str \| None` |  | `None` |
| `auth_type` | `str \| None` |  | `None` |
| `auth_config` | `Mapping[str, Any] \| None` |  | `None` |
| `api_key` | `str \| None` |  | `None` |
| `endpoint_url` | `str \| None` |  | `None` |
| `vendor_region` | `str \| None` |  | `None` |
| `dimension` | `int \| None` |  | `None` |

#### `get_model_trust_identity`\{#models-gateway-get_model_trust_identity}

Read cross-cloud IAM/OIDC trust identity and outbound NAT EIPs for a project in a region (GET /v2/models/trust-identity).

RESTful API operation: `GET /v2/models/trust-identity`

```python
get_model_trust_identity(project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `get_model_usage`\{#models-gateway-get_model_usage}

Read aggregated model gateway token and request usage for a project in a region (GET /v2/models/usage).

RESTful API operation: `GET /v2/models/usage`

```python
get_model_usage(project_id: str | None = None, region_id: str | None = None, range: str | None = None, start_time: str | None = None, end_time: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `range` | `str \| None` |  | `None` |
| `start_time` | `str \| None` |  | `None` |
| `end_time` | `str \| None` |  | `None` |

### `models.credentials` — `ModelCredentialsClient`\{#section-models-credentials}

#### `list`\{#models-credentials-list}

List project-scoped model credentials in a region (`GET /v2/models/credentials`).

```python
list(project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `create`\{#models-credentials-create}

Create a project-scoped model credential in a region (`POST /v2/models/credentials`).

```python
create(name: str, provider: str, auth_type: str, api_key: str | None = None, auth_config: Mapping[str, Any] | None = None, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `name` | `str` | Yes |  |
| `provider` | `str` | Yes |  |
| `auth_type` | `str` | Yes |  |
| `api_key` | `str \| None` |  | `None` |
| `auth_config` | `Mapping[str, Any] \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `update`\{#models-credentials-update}

Update or rotate a project-scoped model credential (`PATCH /v2/models/credentials/{credentialId}`).

```python
update(credential_id: str, name: str | None = None, api_key: str | None = None, auth_config: Mapping[str, Any] | None = None, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `credential_id` | `str` | Yes |  |
| `name` | `str \| None` |  | `None` |
| `api_key` | `str \| None` |  | `None` |
| `auth_config` | `Mapping[str, Any] \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `delete`\{#models-credentials-delete}

Delete an unreferenced project-scoped model credential (`DELETE /v2/models/credentials/{credentialId}`).

```python
delete(credential_id: str, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `credential_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `models.endpoints` — `ModelEndpointsClient`\{#section-models-endpoints}

#### `list`\{#models-endpoints-list}

List active Zilliz Proxy models and project model endpoints (`GET /v2/models/endpoints`).

```python
list(capability: str | None = None, mode: str | None = None, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `capability` | `str \| None` |  | `None` |
| `mode` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `get`\{#models-endpoints-get}

Read a model endpoint by ID (`GET /v2/models/endpoints/{endpointId}`).

```python
get(endpoint_id: str, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `endpoint_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `create`\{#models-endpoints-create}

Create a project-scoped OWN_KEY or OWN_MODEL endpoint (`POST /v2/models/endpoints`).

```python
create(model_name: str, mode: str, capability: str, provider: str, upstream_model: str, credential_id: str | None = None, endpoint_url: str | None = None, vendor_region: str | None = None, exposure: str | None = None, rpm_limit: int | None = None, tpm_limit: int | None = None, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `model_name` | `str` | Yes |  |
| `mode` | `str` | Yes |  |
| `capability` | `str` | Yes |  |
| `provider` | `str` | Yes |  |
| `upstream_model` | `str` | Yes |  |
| `credential_id` | `str \| None` |  | `None` |
| `endpoint_url` | `str \| None` |  | `None` |
| `vendor_region` | `str \| None` |  | `None` |
| `exposure` | `str \| None` |  | `None` |
| `rpm_limit` | `int \| None` |  | `None` |
| `tpm_limit` | `int \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `update`\{#models-endpoints-update}

Update a project-scoped model endpoint (`PATCH /v2/models/endpoints/{endpointId}`).

```python
update(endpoint_id: str, upstream_model: str | None = None, credential_id: str | None = None, endpoint_url: str | None = None, vendor_region: str | None = None, exposure: str | None = None, status: str | None = None, rpm_limit: int | None = None, tpm_limit: int | None = None, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `endpoint_id` | `str` | Yes |  |
| `upstream_model` | `str \| None` |  | `None` |
| `credential_id` | `str \| None` |  | `None` |
| `endpoint_url` | `str \| None` |  | `None` |
| `vendor_region` | `str \| None` |  | `None` |
| `exposure` | `str \| None` |  | `None` |
| `status` | `str \| None` |  | `None` |
| `rpm_limit` | `int \| None` |  | `None` |
| `tpm_limit` | `int \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

#### `delete`\{#models-endpoints-delete}

Delete a project-scoped model endpoint (`DELETE /v2/models/endpoints/{endpointId}`).

```python
delete(endpoint_id: str, project_id: str | None = None, region_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `endpoint_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `models.integrations` — `ModelIntegrationsClient`\{#section-models-integrations}

#### `list_model_integrations`\{#models-integrations-list_model_integrations}

List Model Integrations (GET /v2/model-integrations).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/model-integrations`

```python
list_model_integrations(project_id: str, current_page: int, page_size: int, provider: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `current_page` | `int` | Yes |  |
| `page_size` | `int` | Yes |  |
| `provider` | `str \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`modelIntegrations`, count=`count`

**Iteration:** `iter_model_integrations(...)` walks every page of this operation — see [`iter_model_integrations`](#models-integrations-iter_model_integrations).

#### `iter_model_integrations`\{#models-integrations-iter_model_integrations}

Iterate all items from list_model_integrations across pages.

```python
iter_model_integrations(project_id: str, current_page: int, page_size: int, provider: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `current_page` | `int` | Yes |  |
| `page_size` | `int` | Yes |  |
| `provider` | `str \| None` |  | `None` |

#### `create_model_integration`\{#models-integrations-create_model_integration}

Create Model Integration (POST /v2/model-integrations).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/model-integrations`

```python
create_model_integration(project_id: str, name: str, provider: str, config: Mapping[str, Any], description: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `name` | `str` | Yes |  |
| `provider` | `str` | Yes |  |
| `config` | `Mapping[str, Any]` | Yes |  |
| `description` | `str \| None` |  | `None` |

#### `validate_model_integration`\{#models-integrations-validate_model_integration}

Validate Model Integration (POST /v2/model-integrations/validate).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/model-integrations/validate`

```python
validate_model_integration(project_id: str, provider: str, config: Mapping[str, Any], extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `provider` | `str` | Yes |  |
| `config` | `Mapping[str, Any]` | Yes |  |

#### `delete_model_integration`\{#models-integrations-delete_model_integration}

Delete Model Integration (DELETE /v2/model-integrations/\{integrationId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/model-integrations/{integrationId}`

```python
delete_model_integration(integration_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `integration_id` | `str` | Yes |  |

#### `describe_model_integration`\{#models-integrations-describe_model_integration}

Describe Model Integration (GET /v2/model-integrations/\{integrationId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/model-integrations/{integrationId}`

```python
describe_model_integration(integration_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `integration_id` | `str` | Yes |  |

#### `update_model_integration`\{#models-integrations-update_model_integration}

Update Model Integration (PUT /v2/model-integrations/\{integrationId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PUT /v2/model-integrations/{integrationId}`

```python
update_model_integration(integration_id: str, name: str | None = None, description: str | None = None, config: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `integration_id` | `str` | Yes |  |
| `name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `config` | `Mapping[str, Any] \| None` |  | `None` |

#### `get`\{#models-integrations-get}

Describe Model Integration (GET /v2/model-integrations/\{integrationId\}).

```python
get(integration_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `integration_id` | `str` | Yes |  |

#### `update`\{#models-integrations-update}

Update Model Integration (PUT /v2/model-integrations/\{integrationId\}).

```python
update(integration_id: str, name: str | None = None, description: str | None = None, config: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `integration_id` | `str` | Yes |  |
| `name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `config` | `Mapping[str, Any] \| None` |  | `None` |

#### `delete`\{#models-integrations-delete}

Delete Model Integration (DELETE /v2/model-integrations/\{integrationId\}).

```python
delete(integration_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `integration_id` | `str` | Yes |  |

#### `create`\{#models-integrations-create}

Create a project-scoped model provider integration.

```python
create(project_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |

#### `list`\{#models-integrations-list}

List model provider integrations in a project.

```python
list(project_id: str | None = None, current_page: int = 1, page_size: int = 10) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `current_page` | `int` |  | `1` |
| `page_size` | `int` |  | `10` |

#### `iter`\{#models-integrations-iter}

Iterate all model provider integrations in a project across pages.

```python
iter(project_id: str | None = None, current_page: int = 1, page_size: int = 50) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `current_page` | `int` |  | `1` |
| `page_size` | `int` |  | `50` |

#### `validate`\{#models-integrations-validate}

Validate model provider credentials without saving an integration.

```python
validate(project_id: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
