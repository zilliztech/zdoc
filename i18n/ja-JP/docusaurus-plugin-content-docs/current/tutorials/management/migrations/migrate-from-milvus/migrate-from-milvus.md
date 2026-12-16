---
title: "Milvus から Zilliz Cloud への移行 | Cloud"
slug: /migrate-from-milvus
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Milvus は、スケーラブルな類似検索と AI アプリケーション向けに最適化されたオープンソースのベクトルデータベースです。高いパフォーマンスと使いやすさで知られ、大規模なベクトルデータの管理に広く使用されています。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-migrate-from-milvus
sidebar_label: "Milvus から移行"
sidebar_position: 42
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/migrate-from-milvus/source.md"

---

import DocCardList from '@theme/DocCardList';

# Milvus から Zilliz Cloud への移行

[Milvus][milvus-docs] は、スケーラブルな類似検索と AI アプリケーション向けに最適化されたオープンソースのベクトルデータベースです。高いパフォーマンスと使いやすさで知られ、大規模なベクトルデータの管理に広く使用されています。

Zilliz Cloud は、マネージド Milvus サービスを提供することでデプロイとメンテナンスを簡素化し、既存の Milvus デプロイをクラウドへ簡単に移行できるようにします。Milvus インスタンスに接続するかバックアップをアップロードすることで、ベクトルデータを Zilliz Cloud に転送できます。


[エンドポイント経由](./via-endpoint) で移行する場合、インデックスの作成をスキップできます。バックアップファイルおよびバックアップツールによる移行では、このオプションはサポートされていません。


Zilliz Cloud では、Milvus からデータを移行するための次の方法を提供しています。

<DocCardList />

[milvus-docs]: https://milvus.io/docs
