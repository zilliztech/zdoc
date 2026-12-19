---
title: "zillizcloud_byoc_vpc_endpoint_service（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_byoc_vpc_endpoint_service
sidebar_label: "zillizcloud_byoc_vpc_endpoint_service"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询将 BYOC 数据平面连接到 Zilliz 控制平面所用的私有端点服务的 Zilliz Cloud Terraform Provider 数据源。 | Cloud"
sidebar_position: 28
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_vpc_endpoint_service（数据源）

用于查询将 BYOC 数据平面连接到 Zilliz 控制平面所用的私有端点服务的 Zilliz Cloud Terraform Provider 数据源。

## Schema\{#schema}

- `cloud_id` (字符串) **必填**\
    云服务商 ID，例如 aws。
- `endpoint_service` (字符串) **只读**\
    完整的私有端点服务名称。
- `region` (字符串) **必填**\
    云原生地域，例如 ap-southeast-7。