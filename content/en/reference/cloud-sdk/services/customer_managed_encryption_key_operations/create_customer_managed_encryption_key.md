---
title: "create_customer_managed_encryption_key() | Cloud"
slug: /cloud-sdk/services/customer_managed_encryption_key_operations/create_customer_managed_encryption_key
sidebar_label: "create_customer_managed_encryption_key()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Creates a customer-managed encryption key configuration for a project and region via `POST /v2/customerManagedEncryptionKeys`. | Cloud"
sidebar_position: 95
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_customer_managed_encryption_key()

Creates a customer-managed encryption key configuration for a project and region via `POST /v2/customerManagedEncryptionKeys`.

## Request syntax\{#request-syntax}

```python
create_customer_managed_encryption_key(
    project_id: str,
    region_id: str,
    key_identifier: str,
    external_cred: Mapping[str, Any],
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/customerManagedEncryptionKeys`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    Zilliz Cloud project identifier.
- **region_id** (*str*) -

    **[REQUIRED]**

    Identifier of the cloud region, such as `aws-us-west-2`.
- **key_identifier** (*str*) -

    **[REQUIRED]**

    Identifier of the Cloud KMS key provided for the customer-managed encryption key.
- **external_cred** (*Mapping[str, Any]*) -

    **[REQUIRED]**

    Cloud-specific credential mapping for the customer-managed key.

**TRANSPORT PARAMETERS:**

Transport keyword arguments are omitted from the parameter list above; the method signature shows which ones the method accepts.

- **extra_query** (*Mapping[str, Any] | None*) -

    Additional query-string parameters merged into the request query. For region-plane operations, values that conflict with the client's `project_id` or `region_id` raise `ContextMismatchError`.
- **extra_body** (*Mapping[str, Any] | None*) -

    Additional JSON body fields merged into the request body on operations that send a body.
- **extra_headers** (*Mapping[str, str] | None*) -

    Additional HTTP headers merged into the request headers.
- **return_raw** (*bool*) -

    Return the full response envelope (`code` and `data`) instead of the unwrapped `data` payload. Not accepted by `iter_*` helpers.
- **timeout** (*float | tuple[float, float] | None*) -

    Request timeout in seconds (`(connect, read)` tuple or a single value); on connect helpers it is passed to the underlying client. `None` uses the client default (`(10.0, 60.0)` for HTTP; SSE requests default to `(10.0, 310.0)`). On polling helpers that also accept `poll_interval`, `timeout` bounds the overall wait and `request_timeout` bounds each HTTP request.
- **max_pages** (*int*) -

    Maximum number of pages walked by `iter_*` helpers.
- **poll_interval** (*float*) -

    Delay in seconds between status polls on helpers that wait for a terminal state.
- **stream** (*bool*) -

    Request a streaming response on streaming methods.

HTTP `GET` requests are retried up to 3 attempts with exponential backoff (`0.5s`, `1.0s`) on timeouts, connection errors, and HTTP `500`/`502`/`503`/`504`; other methods are not retried automatically.

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.customer_managed_encryption_key_operations.create_customer_managed_encryption_key(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        key_identifier="arn:aws:kms:us-west-2:123456789012:key/00000000-0000-0000-0000-000000000000",
        external_cred={"roleArn": "arn:aws:iam::123456789012:role/zilliz-cmek"},
    )
```
