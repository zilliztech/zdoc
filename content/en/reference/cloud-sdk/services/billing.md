---
title: "billing | Cloud"
slug: /cloud-sdk/services/billing
sidebar_label: "billing"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Global Billing control-plane namespace (`client.billing.usage` and `client.billing.invoices`). | Cloud"
sidebar_position: 4
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# billing

Global Billing control-plane namespace (`client.billing.usage` and `client.billing.invoices`).

## Client\{#client}
- Client: `BillingClient` — `client.billing`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `billing` — `BillingClient`\{#section-billing}

### `billing.usage` — `GeneratedUsageClient`\{#section-billing-usage}

#### `query_usage`\{#billing-usage-query_usage}

Query Daily Usage (POST /v2/usage/query).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/usage/query`

```python
query_usage(start: str | None = None, end: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `start` | `str \| None` |  | `None` |
| `end` | `str \| None` |  | `None` |

### `billing.invoices` — `InvoicesClient`\{#section-billing-invoices}

#### `list_invoices`\{#billing-invoices-list_invoices}

List Invoices (GET /v2/invoices).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/invoices`

```python
list_invoices(page_size: int | None = None, current_page: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `page_size` | `int \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`invoices`, count=`count`

**Iteration:** `iter_invoices(...)` walks every page of this operation — see [`iter_invoices`](#billing-invoices-iter_invoices).

#### `iter_invoices`\{#billing-invoices-iter_invoices}

Iterate all items from list_invoices across pages.

```python
iter_invoices(page_size: int | None = None, current_page: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `page_size` | `int \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |

#### `get_invoices`\{#billing-invoices-get_invoices}

Describe Invoice (GET /v2/invoices/\{INVOICE_ID\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/invoices/{INVOICE_ID}`

```python
get_invoices(invoice_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `invoice_id` | `str` | Yes |  |

**Iteration:** `iter_invoices(...)` walks every page of this operation — see [`iter_invoices`](#billing-invoices-iter_invoices).

#### `download_invoice_pdf`\{#billing-invoices-download_invoice_pdf}

Download Invoice PDF (GET /v2/invoices/\{INVOICE_ID\}/downloadPdf).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/invoices/{INVOICE_ID}/downloadPdf`

```python
download_invoice_pdf(invoice_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `invoice_id` | `str` | Yes |  |

#### `download_invoice_pdf_bytes`\{#billing-invoices-download_invoice_pdf_bytes}

Download an invoice PDF and decode the Base64 JSON payload into raw PDF bytes.

```python
download_invoice_pdf_bytes(invoice_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> bytes
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `invoice_id` | `str` | Yes |  |
