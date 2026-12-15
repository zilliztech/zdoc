---
title: "ストレージリクエストコスト | Cloud"
slug: /storage-request-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "ストレージリクエストコストは、Lake-Search での Search、インデックスの構築タスク、およびボリュームファイルの読み取りまたは書き込みによって生成される操作を対象とするストレージコストの一種です。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-storage-request-cost
sidebar_label: "ストレージリクエスト"
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/storage-request-cost/source.md"

---

# ストレージリクエストコスト

ストレージリクエストコストは、Lake-Search での Search、インデックスの構築タスク、およびボリュームファイルの読み取りまたは書き込みによって生成される操作を対象とするストレージコストの一種です。

## ストレージリクエストコストの発生要因\{#sources-of-storage-request-cost}

リクエストは 2 つのクラスに分類されます。

- **クラス 1**：`PUT`, `COPY`, `POST`, `LIST`

- **クラス 2**：`GET`, `SELECT`

Zilliz Cloud では、以下の操作でストレージリクエストコストが発生します。

- オンデマンドシナリオで使用するデータベース内のマネージドコレクションに対してインデックスを構築します。この操作では、クラス 1 とクラス 2 の両方のリクエストコストが発生します。

- インデックスのみがロードされている場合に、オンデマンドシナリオで使用するデータベース内のマネージドコレクションに対して検索を実行します。この操作では、クラス 2 のリクエストコストが発生します。

- 読み取りと書き込みを含むボリュームファイル操作を実行します。この操作では、クラス 1 とクラス 2 の両方のリクエストコストが発生します。

以下の操作では、ストレージリクエストコストは発生しません。

- 外部コレクションに対するすべての操作では、ストレージリクエストコストは発生しません。

- オンデマンドシナリオで使用するデータベースに、オブジェクトストレージからデータをインポートしても、ストレージリクエストコストは発生しません。

- パフォーマンス最適化型または容量最適化型のベクトルデータベースでインデックス構築/search を実行しても、ストレージリクエストコストは発生しません。

### コストの計算\{#cost-calculation}

```plaintext
Storage Requests Cost = (Class 1 Request Count x Class 1 Unit Price)
                      + (Class 2 Request Count x Class 2 Unit Price)
```

- **クラス 1 のリクエスト数**：クラス 1 に分類されるリクエストの件数です。

- **クラス 2 のリクエスト数**：クラス 2 に分類されるリクエストの件数です。

- **単価**：クラウドリージョンとリクエストクラスによって決まります。詳細は、[Zilliz Cloud の料金](https://zilliz.com/pricing/pricing-guide) を参照してください。

## 例\{#example}

1 つの請求期間における使用量が次のとおりであるとします。

- **リージョン**：AWS us-east-1

- **クラス 1 のリクエスト数**：200,000

- **クラス 2 のリクエスト数**：1,200,000

単価は次のとおりです。

- **クラス 1 の単価** = 1M リクエストあたり &#36;5.00

- **クラス 2 の単価** = 1M リクエストあたり &#36;0.4

この場合、ストレージリクエストコストの合計は `(0.2 x 5.00) + (1.2 x 0.40) = $1.48` です。
