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
description: "zilliz-sdk Python 包中 ZillizCloudClient 的参考文档，涵盖安装、客户端构建，以及在全局控制面、区域控制面和数据面中定位服务客户端。 | Cloud"
sidebar_position: 0
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# Zilliz SDK (Python)

zilliz-sdk Python 包中 ZillizCloudClient 的参考文档，涵盖安装、客户端构建，以及在全局控制面、区域控制面和数据面中定位服务客户端。

## 安装\{#installation}

```bash
pip install zilliz-sdk
```

## 客户端构造\{#client-construction}

```python
from zilliz_sdk import ZillizCloudClient

client = ZillizCloudClient(
    project_url="https://in03-xxx.api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    project_id="proj-xxx",
    region_id="us-west-2",
)
```

## 操作面\{#operation-planes}

| 操作面 | 服务客户端数 |
| --- | --- |
| 全局控制面 | 19 |
| 区域控制面 | 5 |
| 数据面 | 19 |

## Extras 门控客户端\{#extras-gated-clients}

`client.milvus`、`client.spark` 与 `client.ray` 是外部工具（pymilvus、Apache Spark、Ray）的包装入口。调用前请先安装对应的可选 extra：

```bash
pip install "zilliz-sdk[milvus]"   # pymilvus
pip install "zilliz-sdk[spark]"    # Apache Spark
pip install "zilliz-sdk[ray]"      # Ray

# 需要多个 extra 时可合并安装：
pip install "zilliz-sdk[milvus,spark,ray]"
```

基础安装 `pip install zilliz-sdk` 只包含 HTTP 客户端（`requests`）。Zilliz Cloud Notebook 运行镜像已预装该包及 `[milvus]` extra。请以外被包装工具的官方文档为准；本参考只覆盖 SDK 如何移交调用。
