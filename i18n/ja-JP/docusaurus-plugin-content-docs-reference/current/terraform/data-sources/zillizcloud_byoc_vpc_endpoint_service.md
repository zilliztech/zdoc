---
title: "zillizcloud_byoc_vpc_endpoint_service（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_byoc_vpc_endpoint_service
sidebar_label: "zillizcloud_byoc_vpc_endpoint_service"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "BYOC データプレーンを Zilliz コントロールプレーンに接続するために使用されるプライベートエンドポイントサービスを取得します。 | Cloud"
sidebar_position: 28
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_vpc_endpoint_service（データソース）

BYOC データプレーンを Zilliz コントロールプレーンに接続するために使用されるプライベートエンドポイントサービスを取得します。

## Schema\{#schema}

- `cloud_id` (文字列) **必須**\
    クラウドプロバイダー ID（例: aws）。
- `endpoint_service` (文字列) **読み取り専用**\
    プライベートエンドポイントサービスの完全な名前。
- `region` (文字列) **必須**\
    クラウドネイティブリージョン（例: ap-southeast-7）。