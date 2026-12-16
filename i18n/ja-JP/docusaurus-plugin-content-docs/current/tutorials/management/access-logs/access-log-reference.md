---
title: "アクセスログリファレンス | Cloud"
slug: /access-log-reference
beta: PUBLIC
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このリファレンスでは、アクセスログの操作を特定し、実行時間を確認し、結果を検査する方法を説明します。JSON、Elastic Common スキーマ（ECS）、OpenTelemetry（OTel）の出力を扱います。転送を有効にしてフィールドを選択するには、アクセスログの設定を参照してください。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-access-log-reference
sidebar_label: "アクセスログリファレンス"
sidebar_position: 71
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/access-log-reference/source.md"

---

# アクセスログリファレンス

このリファレンスでは、アクセスログの操作を特定し、実行時間を確認し、結果を検査する方法を説明します。**JSON**、Elastic Common スキーマ **（ECS）**、OpenTelemetry **（OTel）** の出力を扱います。転送を有効にしてフィールドを選択するには、[アクセスログの設定](./configure-access-logs) を参照してください。

## ログ形式\{#log-formats}

HTTPS 転送では、3つすべての形式で改行区切り JSON（NDJSON）を使用し、1 行につき 1 件のログエントリを記述します。各行を JSON オブジェクトとして解析し、選択した形式に従ってレコードを読み取ります。

| 形式 | ログフィールドの確認先 |
| --- | --- |
| JSON | `params.execution_time` などのフィールドをオブジェクトから直接読み取ります。 |
| ECS | `event.duration` などの標準フィールドを読み取ります。元のレコード全体は `zilliz.original` にあるオブジェクトです。 |
| OTel | `timeUnixNano` と `attributes` を読み取ります。元のレコードにアクセスするには、`body.stringValue` を JSON として解析します。 |

`cluster_id`、`log_type`、`user` は常に含まれます。その他のフィールドは、**Output Fields** の選択内容と操作によって異なります。コレクションの詳細、実行時間、入力パラメーター、結果は `params` の下にネストされます。

## ログフィールド\{#log-fields}

以下の表では、元の JSON レコードのフィールドについて説明します。ECS 出力では、これらのフィールドは `zilliz.original` の下にネストされます。たとえば、`params.execution_time` は `zilliz.original.params.execution_time` になります。OTel 出力では、同じフィールドを読み取るために `body.stringValue` を JSON として解析します。フィールドは、選択した Output Fields と操作によって異なります。たとえば、Query には類似度スコアがありません。

### 共通フィールド\{#common-fields}

| フィールド | JSON 型 | 説明 |
| --- | --- | --- |
| `cluster_id` | string | リクエストを処理したクラスターの識別子です。 |
| `log_type` | string | ログカテゴリです。値は `ACCESS` です。 |
| `user` | string | リクエストを発行した主体です。ユーザー名や API キー識別子などが該当します。 |
| `action` | string | 操作名です。アクセスログは `Search`、`HybridSearch`、`Query` をサポートしています。どれを記録するかは **Operations** の選択内容によって決まります。 |
| `timestamp` | integer | 記録されたリクエストの時刻です。ミリ秒単位の Unix タイムスタンプです。 |
| `params` | object | 操作固有のフィールドです。解析するときは、以下に示すネストされたパスを使用します。 |

### リクエストおよび実行フィールド\{#request-and-execution-fields}

| フィールド | JSON 型 | 説明 |
| --- | --- | --- |
| `params.collection` | string | リクエストでアクセスしたコレクションの名前です。 |
| `params.execution_time` | string | サーバー側の実行時間です。単位が含まれます。値は `23.543546ms` や `973.39µs` など、異なる単位を使用できます。実行時間を比較する前に、共通の単位に変換してください。 |
| `params.expr` | string（この例の場合） | フィルター式です。Search 例ではフィルターが指定されていないため空文字列です。Query 例では `primary_key in [1,2,3]` が記録されています。 |
| `params.nq` | integer | クエリベクトル数です。Search 例にはベクトルが 1つ含まれています。 |
| `params.limit` | integer | 要求された結果の最大数です。Query 例では `3` が記録されています。 |
| `params.input_params` | object | 追加のリクエストパラメーターです。Search 例には `anns_field`、`topk`、`offset` が含まれ、Query 例には `limit` が含まれます。このオブジェクト内の値は、数値設定を含め、文字列にすることができます。 |

### 結果フィールド\{#result-fields}

| フィールド | JSON 型 | 説明 |
| --- | --- | --- |
| `params.result_num` | integer | 操作によって返された結果の数です。 |
| `params.result_pks` | array | 返されたエンティティの主キーです。例では INT64 の主キーを使用しているため、数値が含まれます。 |
| `params.result_scores` | 数値の配列 | 返された検索結果に対応するスコアです。このフィールドは Search 例に含まれ、Query 例には含まれません。 |

### Query フィールドの違い\{#query-field-differences}

この Query は 3 つの主キーでフィルター処理します。Search とは異なり、ベクトル数や類似度スコアはありません。`params.limit` は数値ですが、`params.input_params.limit` は文字列です。この完全な JSON レコードは実際の HTTPS 配信から取得したもので、クラスターと呼び出し元の識別子は置き換えられています。

```json
{
  "action": "Query",
  "cluster_id": "in01-example",
  "log_type": "ACCESS",
  "params": {
    "collection": "docs_log_sample_20261110",
    "execution_time": "2.39537ms",
    "expr": "primary_key in [1,2,3]",
    "input_params": {
      "limit": "3"
    },
    "limit": 3,
    "result_num": 3,
    "result_pks": [
      1,
      2,
      3
    ]
  },
  "timestamp": 1794300445287,
  "user": "key-example"
}
```

## 形式のマッピング\{#format-mappings}

これらのマッピングを使用して、各形式の共通フィールドを特定します。OTel 列では、`timeUnixNano` を除くすべての名前が `attributes` 配列内のキーです。文字列属性は `value.stringValue` を使用します。

| フィールド | JSON | ECS | OTel |
| --- | --- | --- | --- |
| 時刻 | `timestamp` — ミリ秒 | `@timestamp` — UTC 日時 | `timeUnixNano` — 文字列のナノ秒 |
| 実行時間 | `params.execution_time` — 単位付きの文字列 | `event.duration` — 数値のナノ秒 | `event.duration` — `value.intValue` 内のナノ秒（文字列） |
| 操作 | `action` | `event.action` | `event.action` |
| 呼び出し元 | `user` | `user.name` | `user.name` |
| クラスター | `cluster_id` | `zilliz.original.cluster_id` | `zilliz.cluster.id` |
| ログの種類 | `log_type` = ACCESS | `event.dataset` = `zilliz.milvus.access` | `zilliz.log.type` = ACCESS |

コレクションの詳細、リクエストパラメーター、結果は元のレコードに残り、上記のマッピングでは個別のフィールドに展開されません。アクセスログの例では出力フィールドの一部のみを選択しているため、ステータスやトレース情報は含まれていません。

## 例\{#examples}

以下の完全なレコードは実際の HTTPS 配信から取得したものです。識別情報の値は置き換えられていますが、その他のフィールドと値は変更されていません。読みやすくするため、改行とインデントが追加されています。例では、4 次元のベクトルフィールドと INT64 主キーを持つコレクションを使用しています。

### JSON の例\{#json-example}

このリクエストは 1 つのベクトルで検索し、3 件の一致を返します。要求された結果数は `params.input_params.topk` 内の文字列 `"3"` です。`params.result_num` には実際の件数が数値 `3` として記録されます。

```json
{
  "action": "Search",
  "cluster_id": "in01-example",
  "log_type": "ACCESS",
  "params": {
    "collection": "docs_log_sample_20261110",
    "execution_time": "23.543546ms",
    "expr": "",
    "input_params": {
      "anns_field": "vector",
      "offset": "0",
      "params": "{}",
      "round_decimal": "-1",
      "topk": "3"
    },
    "nq": 1,
    "result_num": 3,
    "result_pks": [
      10,
      11,
      9
    ],
    "result_scores": [
      1,
      0.9988664,
      0.9986361
    ]
  },
  "timestamp": 1794300429632,
  "user": "key-example"
}
```

### ECS の例\{#ecs-example}

この Search レコードは ECS バージョン `8.11.0` を宣言しています。標準フィールドは、`zilliz.original` にある完全なレコードとともに表示されます。

```json
{
  "@timestamp": "2026-11-10T09:23:25.97Z",
  "ecs": {
    "version": "8.11.0"
  },
  "event": {
    "action": "Search",
    "category": [
      "database"
    ],
    "dataset": "zilliz.milvus.access",
    "duration": 4868781,
    "kind": "event",
    "type": [
      "access"
    ]
  },
  "user": {
    "name": "key-example"
  },
  "zilliz": {
    "original": {
      "action": "Search",
      "cluster_id": "in01-example",
      "log_type": "ACCESS",
      "params": {
        "collection": "docs_log_sample_20261110",
        "execution_time": "4.868781ms",
        "expr": "",
        "input_params": {
          "anns_field": "vector",
          "offset": "0",
          "params": "{}",
          "round_decimal": "-1",
          "topk": "3"
        },
        "nq": 1,
        "result_num": 3,
        "result_pks": [
          10,
          11,
          9
        ],
        "result_scores": [
          1,
          0.9988664,
          0.9986361
        ]
      },
      "timestamp": 1794302605970,
      "user": "key-example"
    }
  }
}
```

### OTel の例\{#otel-example}

この Search レコードには、元の JSON がエスケープされた文字列として `body.stringValue` に含まれ、マッピングされた `attributes` も含まれています。各 NDJSON 行は 1 件の個別のログレコードであり、`resourceLogs` エンベロープはありません。

```json
{
  "timeUnixNano": "1794302922141000000",
  "body": {
    "stringValue": "{\"action\":\"Search\",\"cluster_id\":\"in01-example\",\"log_type\":\"ACCESS\",\"params\":{\"collection\":\"docs_log_sample_20261110\",\"execution_time\":\"1.579877ms\",\"expr\":\"\",\"input_params\":{\"anns_field\":\"vector\",\"offset\":\"0\",\"params\":\"{}\",\"round_decimal\":\"-1\",\"topk\":\"3\"},\"nq\":1,\"result_num\":3,\"result_pks\":[10,11,9],\"result_scores\":[1,0.9988664,0.9986361]},\"timestamp\":1794302922141,\"user\":\"key-example\"}"
  },
  "attributes": [
    {
      "key": "zilliz.cluster.id",
      "value": {
        "stringValue": "in01-example"
      }
    },
    {
      "key": "zilliz.log.type",
      "value": {
        "stringValue": "ACCESS"
      }
    },
    {
      "key": "user.name",
      "value": {
        "stringValue": "key-example"
      }
    },
    {
      "key": "event.action",
      "value": {
        "stringValue": "Search"
      }
    },
    {
      "key": "event.duration",
      "value": {
        "intValue": "1579877"
      }
    }
  ]
}
```

`timeUnixNano` または `value.intValue` を読み取るときは、整数の精度を維持してください。たとえば、JavaScript でナノ秒のタイムスタンプには `BigInt` を使用します。
