---
title: "ストレージリクエストコスト | Cloud"
slug: /storage-request-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "ストレージリクエストコストは、Lake-Search での Search、インデックス構築タスク、およびボリュームファイルの読み取りまたは書き込みによって発生する操作を対象とするストレージコストの一種です。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-storage-request-cost
sidebar_label: "ストレージリクエスト"
sidebar_position: 103
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/storage-request-cost/source.md"

---

# ストレージリクエストコスト

ストレージリクエストコストは、Lake-Search での Search、インデックス構築タスク、およびボリュームファイルの読み取りまたは書き込みによって発生する操作を対象とするストレージコストの一種です。

## ストレージリクエストコストの発生源\{#sources-of-storage-request-cost}

リクエストは 2 つのクラスに分類されます。

- **クラス 1**: `PUT`, `COPY`, `POST`, `LIST`

- **クラス 2**: `GET`, `SELECT`

Zilliz Cloud では、次の操作でストレージリクエストコストが発生します。

- オンデマンドシナリオ向けデータベース内のマネージドコレクションに対してインデックスを構築します。これにより、クラス 1 とクラス 2 の両方のリクエストコストが発生します。

- インデックスのみがロードされている場合に、オンデマンドシナリオ向けデータベース内のマネージドコレクションで検索を実行します。これにより、クラス 2 のリクエストコストが発生します。

- 読み取りおよび書き込みを含むボリュームファイル操作。これにより、クラス 1 とクラス 2 の両方のリクエストコストが発生します。

次の操作では、ストレージリクエストコストは発生しません。

- 外部コレクションに対するすべての操作。

- オンデマンドシナリオ向けデータベースへのオブジェクトストレージからのデータのインポート。

- パフォーマンス最適化または容量最適化されたベクトルデータベースでのインデックス構築/search。

### コストの計算\{#cost-calculation}

```plaintext
Storage Requests Cost = (Class 1 Request Count x Class 1 Unit Price)
                      + (Class 2 Request Count x Class 2 Unit Price)
```

- **クラス 1 リクエスト数**: クラス 1 リクエストの数。

- **クラス 2 リクエスト数**: クラス 2 リクエストの数。

- **単価**: クラウドリージョンとリクエストクラスによって決まります。詳細については、[Zilliz Cloud の料金](https://zilliz.com/pricing/pricing-guide) を参照してください。

## 例\{#example}

1 つの請求期間における利用状況が次のとおりであるとします。

- **リージョン**: AWS us-east-1

- **クラス 1 リクエスト数**: 200,000

- **クラス 2 リクエスト数**: 1,200,000

単価は次のとおりです。

- **クラス 1 単価** = &#36;5.00 / 100 万リクエスト

- **クラス 2 単価** = &#36;0.4 / 100 万リクエスト

この場合、ストレージリクエストコストの合計は `(0.2 x 5.00) + (1.2 x 0.40) = $1.48` です。
