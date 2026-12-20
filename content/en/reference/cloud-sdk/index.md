---
title: "Zilliz SDK (Python) | Cloud"
slug: /cloud-sdk
sidebar_label: "Zilliz SDK (Python)"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ZillizCloudClient reference for the zilliz-sdk Python package: install the package, construct the client, and locate every service client across the global control plane, the region control plane and the data plane. | Cloud"
sidebar_position: 0
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# Zilliz SDK (Python)

ZillizCloudClient reference for the zilliz-sdk Python package: install the package, construct the client, and locate every service client across the global control plane, the region control plane and the data plane.

## Installation\{#installation}

```bash
pip install zilliz-sdk
```

## Client construction\{#client-construction}

```python
from zilliz_sdk import ZillizCloudClient

client = ZillizCloudClient(
    project_url="https://in03-xxx.api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    project_id="proj-xxx",
    region_id="us-west-2",
)
```

## Operation planes\{#operation-planes}

| Plane | Service clients |
| --- | --- |
| Global control plane | 19 |
| Region control plane | 5 |
| Data plane | 19 |

## Extras-gated clients\{#extras-gated-clients}

The `client.milvus`, `client.spark` and `client.ray` factories wrap external tools (pymilvus, Apache Spark, Ray). Install the matching optional extra before calling them:

```bash
pip install "zilliz-sdk[milvus]"   # pymilvus
pip install "zilliz-sdk[spark]"    # Apache Spark
pip install "zilliz-sdk[ray]"      # Ray

# Combine extras when needed:
pip install "zilliz-sdk[milvus,spark,ray]"
```

The base `pip install zilliz-sdk` includes only the HTTP client (`requests`). Inside Zilliz Cloud Notebook runtime images the package is pre-installed with the `[milvus]` extra. Follow the wrapped tool's documentation for capability details; this reference only covers how the SDK hands off to them.
