---
title: "アクセスログリファレンス | Cloud"
slug: /access-log-reference
beta: PUBLIC
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このリファレンスを使用して、アクセスログの操作を特定し、実行時間を確認し、結果を検査します。JSON、Elastic Common スキーマ（ECS）、OpenTelemetry（OTel）出力を扱います。転送を有効にしてフィールドを選択する方法については、アクセスログの構成を参照してください。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-access-log-reference
sidebar_label: "アクセスログリファレンス"
sidebar_position: 71
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/access-log-reference/source.md"

---

# アクセスログリファレンス

このリファレンスを使用して、アクセスログの操作を特定し、その実行時間を確認し、結果を検査します。**JSON**、Elastic Common スキーマ **（ECS）**、OpenTelemetry **（OTel）** 出力を扱います。転送を有効にしてフィールドを選択する方法については、[アクセスログの構成](./configure-access-logs) を参照してください。

## ログ形式\{#log-formats}

HTTPS 転送では、3つの形式はすべて改行区切り JSON（NDJSON）を使用し、1 行につき 1 つのログエントリを表します。各行を JSON オブジェクトとして解析し、選択した形式に従ってレコードを読み取ります。

| 形式 | ログフィールドの確認場所 |
| --- | --- |
| JSON | オブジェクトから `params.execution_time` などのフィールドを直接読み取ります。 |
| ECS | `event.duration` などの標準フィールドを読み取ります。元のレコード全体は `zilliz.original` にあるオブジェクトです。 |
| OTel | `timeUnixNano` と `attributes` を読み取ります。元のレコードにアクセスするには、`body.stringValue` を JSON として解析します。 |

`cluster_id`、`log_type`、`user` は常に含まれます。その他のフィールドは、**Output Fields** の選択と操作によって異なります。コレクションの詳細、実行時間、入力パラメーター、結果は `params` の下にネストされます。

## ログフィールド\{#log-fields}

以下の表では、元の JSON レコードのフィールドについて説明します。ECS 出力では、これらのフィールドは `zilliz.original` の下にネストされます。たとえば、`params.execution_time` は `zilliz.original.params.execution_time` になります。OTel 出力では、`body.stringValue` を JSON として解析して同じフィールドを読み取ります。フィールドは、選択した Output Fields と操作によって異なります。たとえば、Query には類似度スコアがありません。

### 共通フィールド\{#common-fields}

| フィールド | JSON 型 | 説明 |
| --- | --- | --- |
| `cluster_id` | string | リクエストを処理したクラスターの識別子です。 |
| `log_type` | string | ログのカテゴリです。値は `ACCESS` です。 |
| `user` | string | リクエストを発行したアイデンティティ（ユーザー名や API キー識別子など）です。 |
| `action` | string | 操作名です。アクセスログは `Search`、`HybridSearch`、`Query` をサポートしており、Operations の選択に応じて記録される操作が決まります。 |
| `timestamp` | integer | ログに記録されたリクエストの時刻です。Unix タイムスタンプ（ミリ秒）で表されます。 |
| `params` | object | 操作固有のフィールドです。解析時には、以下に示すネストされたパスを使用します。 |

### リクエストと実行のフィールド\{#request-and-execution-fields}

| フィールド | JSON 型 | 説明 |
| --- | --- | --- |
| `params.collection` | string | リクエストによってアクセスされたコレクション名です。 |
| `params.execution_time` | string | 単位を含むサーバー側の実行時間です。値には `23.543546ms` や `973.39µs` など、異なる単位を使用できます。期間を比較する前に、共通の単位に変換してください。 |
| `params.expr` | これらの例では文字列 | フィルター式です。Search の例ではフィルターが指定されていないため空の文字列になり、Query の例では `primary_key in [1,2,3]` が記録されます。 |
| `params.nq` | integer | クエリベクトルの数です。Search の例には 1つのベクトルが含まれています。 |
| `params.limit` | integer | 要求された結果の最大数です。Query の例では `3` が記録されます。 |
| `params.input_params` | object | 追加のリクエストパラメーターです。Search の例には `anns_field`、`topk`、`offset` が含まれ、Query の例には `limit` が含まれます。このオブジェクト内の値は、数値設定を含め、文字列にすることができます。 |

### 結果フィールド\{#result-fields}

| フィールド | JSON 型 | 説明 |
| --- | --- | --- |
| `params.result_num` | integer | 操作によって返された結果の数です。 |
| `params.result_pks` | array | 返されたエンティティの主キーです。例では INT64 の主キーを使用しているため、数値が含まれます。 |
| `params.result_scores` | array of numbers | 返された検索結果に対応するスコアです。このフィールドは Search の例に表示され、Query の例にはありません。 |

### Query フィールドの相違点\{#query-field-differences}

この Query は 3つの主キーでフィルター処理します。Search とは異なり、ベクトル数や類似度スコアはありません。`params.limit` は数値ですが、`params.input_params.limit` は文字列です。この完全な JSON レコードは実際の HTTPS 配信から取得されたもので、クラスターと呼び出し元の識別子は置き換えられています。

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

## 形式マッピング\{#format-mappings}

以下のマッピングを使用して、各形式で共通フィールドを特定します。OTel 列では、`timeUnixNano` を除くすべての名前が `attributes` 配列内のキーです。文字列属性は `value.stringValue` を使用します。

| フィールド | JSON | ECS | OTel |
| --- | --- | --- | --- |
| 時刻 | `timestamp` — ミリ秒 | `@timestamp` — UTC 日時 | `timeUnixNano` — 文字列形式のナノ秒 |
| 実行時間 | `params.execution_time` — 単位付きの文字列 | `event.duration` — 数値としてのナノ秒 | `event.duration` — `value.intValue` 内のナノ秒（文字列） |
| 操作 | `action` | `event.action` | `event.action` |
| 呼び出し元 | `user` | `user.name` | `user.name` |
| クラスター | `cluster_id` | `zilliz.original.cluster_id` | `zilliz.cluster.id` |
| ログタイプ | `log_type` = ACCESS | `event.dataset` = `zilliz.milvus.access` | `zilliz.log.type` = ACCESS |

コレクションの詳細、リクエストパラメーター、結果は元のレコードに残り、上記のマッピングで個々のフィールドに展開されることはありません。アクセスログの例では出力フィールドの一部を選択して使用しているため、ステータス情報やトレース情報は含まれていません。

## 例\{#examples}

以下の完全なレコードは、実際の HTTPS 配信から取得されたものです。ID の値は置き換えられており、その他のフィールドと値は変更されていません。読みやすくするために、改行とインデントが追加されています。例では、4 次元のベクトルフィールドと INT64 の主キーを持つコレクションを使用しています。

### JSON の例\{#json-example}

このリクエストは 1つのベクトルで検索し、3 件の一致結果を返します。要求された結果数は `params.input_params.topk` の文字列 `"3"` で、`params.result_num` には実際の件数が数値 `3` として記録されています。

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

この Search レコードは、ECS バージョン `8.11.0` を指定しています。標準フィールドは、`zilliz.original` 内の完全なレコードとともに表示されます。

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

この Search レコードには、元の JSON がエスケープされた文字列として `body.stringValue` に含まれています。また、マッピングされた `attributes` も含まれています。各 NDJSON 行は個別のログレコードであり、`resourceLogs` エンベロープはありません。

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

`timeUnixNano` または `value.intValue` を読み取る際は、整数の精度を維持してください。たとえば、JavaScript ではナノ秒単位のタイムスタンプに `BigInt` を使用します。
