---
title: "customer_managed_encryption_key_operations | Cloud"
slug: /cloud-sdk/services/customer_managed_encryption_key_operations
sidebar_label: "customer_managed_encryption_key_operations"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generated global control-plane operations for customer_managed_encryption_key_operations. | Cloud"
sidebar_position: 7
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# customer_managed_encryption_key_operations

Generated global control-plane operations for customer_managed_encryption_key_operations.

## Client\{#client}
- Client: `GeneratedCustomerManagedEncryptionKeyOperationsClient` — `client.customer_managed_encryption_key_operations`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `list_customer_managed_encryption_keys`\{#customer_managed_encryption_key_operations-list_customer_managed_encryption_keys}

List Customer Managed Encryption Keys (GET /v2/customerManagedEncryptionKeys).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/customerManagedEncryptionKeys`

```python
list_customer_managed_encryption_keys(project_id: str, current_page: int, page_size: int, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `current_page` | `int` | Yes |  |
| `page_size` | `int` | Yes |  |
| `region_id` | `str \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`customerManagedEncryptionKeys`, count=`count`

**Iteration:** `iter_customer_managed_encryption_keys(...)` walks every page of this operation — see [`iter_customer_managed_encryption_keys`](#customer_managed_encryption_key_operations-iter_customer_managed_encryption_keys).

### `iter_customer_managed_encryption_keys`\{#customer_managed_encryption_key_operations-iter_customer_managed_encryption_keys}

Iterate all items from list_customer_managed_encryption_keys across pages.

```python
iter_customer_managed_encryption_keys(project_id: str, current_page: int, page_size: int, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `current_page` | `int` | Yes |  |
| `page_size` | `int` | Yes |  |
| `region_id` | `str \| None` |  | `None` |

### `create_customer_managed_encryption_key`\{#customer_managed_encryption_key_operations-create_customer_managed_encryption_key}

Create Customer Managed Encryption Key Configuration (POST /v2/customerManagedEncryptionKeys).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/customerManagedEncryptionKeys`

```python
create_customer_managed_encryption_key(project_id: str, region_id: str, key_identifier: str, external_cred: Mapping[str, Any], extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
| `key_identifier` | `str` | Yes |  |
| `external_cred` | `Mapping[str, Any]` | Yes |  |

### `prepare_customer_managed_encryption_key_authorization`\{#customer_managed_encryption_key_operations-prepare_customer_managed_encryption_key_authorization}

Prepare Customer Managed Encryption Key Authorization Materials (POST /v2/customerManagedEncryptionKeys/authorizationMaterials).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/customerManagedEncryptionKeys/authorizationMaterials`

```python
prepare_customer_managed_encryption_key_authorization(project_id: str, region_id: str, key_identifier: str | None = None, external_cred: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
| `key_identifier` | `str \| None` |  | `None` |
| `external_cred` | `Mapping[str, Any] \| None` |  | `None` |

### `validate_customer_managed_encryption_key`\{#customer_managed_encryption_key_operations-validate_customer_managed_encryption_key}

Validate Customer Managed Encryption Key Configuration (POST /v2/customerManagedEncryptionKeys/validate).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/customerManagedEncryptionKeys/validate`

```python
validate_customer_managed_encryption_key(project_id: str, region_id: str, key_identifier: str, external_cred: Mapping[str, Any], extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
| `key_identifier` | `str` | Yes |  |
| `external_cred` | `Mapping[str, Any]` | Yes |  |

### `delete_customer_managed_encryption_key`\{#customer_managed_encryption_key_operations-delete_customer_managed_encryption_key}

Delete Customer Managed Encryption Key Configuration (DELETE /v2/customerManagedEncryptionKeys/\{integrationId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/customerManagedEncryptionKeys/{integrationId}`

```python
delete_customer_managed_encryption_key(integration_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `integration_id` | `str` | Yes |  |

### `describe_customer_managed_encryption_key`\{#customer_managed_encryption_key_operations-describe_customer_managed_encryption_key}

Describe Customer Managed Encryption Key (GET /v2/customerManagedEncryptionKeys/\{integrationId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/customerManagedEncryptionKeys/{integrationId}`

```python
describe_customer_managed_encryption_key(integration_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `integration_id` | `str` | Yes |  |
