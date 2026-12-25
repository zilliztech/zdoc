---
title: "create() | Cloud"
slug: /cloud-sdk/services/milvus/collections/create
sidebar_label: "create()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "dimension と metric_type を指定したクイックモード、または完全なスキーマ本体のいずれかでコレクションを作成します。 | Cloud"
sidebar_position: 318
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create()

dimension と metric_type を指定したクイックモード、または完全なスキーマ本体のいずれかでコレクションを作成します。

## Request syntax\{#request-syntax}

```python
create(
    collection_name: str | None = None,
    dimension: int | None = None,
    metric_type: str | None = None,
    id_type: str | None = None,
    auto_id: bool | None = None,
    primary_field_name: str | None = None,
    vector_field_name: str | None = None,
    schema: Mapping[str, Any] | None = None,
    index_params: Sequence[Mapping[str, Any]] | None = None,
    params: Mapping[str, Any] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str | None*) -

    作成するコレクションの名前。
- **dimension** (*int | None*) -

    コレクションのベクトルの次元数。
- **metric_type** (*str | None*) -

    コレクションで使用される距離計量。例：`COSINE`、`L2`、`IP`。
- **id_type** (*str | None*) -

    コレクションの主キーの型。
- **auto_id** (*bool | None*) -

    コレクションが主キーを自動的に生成するかどうかを制御します。
- **primary_field_name** (*str | None*) -

    コレクションの主キーフィールドの名前。
- **vector_field_name** (*str | None*) -

    コレクション内のベクトルフィールドの名前。
- **schema** (*Mapping[str, Any] | None*) -

    作成するコレクションを記述する完全なスキーマ。
- **index_params** (*Sequence[Mapping[str, Any]] | None*) -

    コレクションまたはインデックス作成リクエストのインデックス定義。
- **params** (*Mapping[str, Any] | None*) -

    Milvus の作成リクエストで送信されるコレクションの追加パラメータ。
- **options** -

    Milvus の REST 操作に転送される追加のキーワード引数。

**TRANSPORT PARAMETERS:**

トランスポート用のキーワード引数は上記のパラメータ一覧から省略されています。メソッドシグネチャに、そのメソッドが受け付ける引数が示されています。

- **extra_query** (*Mapping[str, Any] | None*) -

    リクエストクエリにマージされる追加のクエリ文字列パラメータ。リージョンプレーン操作では、クライアントの `project_id` または `region_id` と競合する値は `ContextMismatchError` を発生させます。
- **extra_body** (*Mapping[str, Any] | None*) -

    ボディを送信する操作で、リクエストボディにマージされる追加の JSON ボディフィールド。
- **extra_headers** (*Mapping[str, str] | None*) -

    リクエストヘッダーにマージされる追加の HTTP ヘッダー。
- **return_raw** (*bool*) -

    アンラップされた `data` ペイロードではなく、完全なレスポンスエンベロープ（`code` と `data`）を返します。`iter_*` ヘルパーでは受け付けられません。
- **timeout** (*float | tuple[float, float] | None*) -

    リクエストのタイムアウト（秒単位）（`(connect, read)` タプルまたは単一の値）。connect ヘルパーでは、基盤となるクライアントに渡されます。`None` の場合はクライアントのデフォルト（HTTP では `(10.0, 60.0)`、SSE リクエストでは `(10.0, 310.0)`）が使用されます。`poll_interval` も受け付けるポーリングヘルパーでは、`timeout` が待機全体を制限し、`request_timeout` が各 HTTP リクエストを制限します。
- **max_pages** (*int*) -

    `iter_*` ヘルパーがたどるページの最大数。
- **poll_interval** (*float*) -

    終了状態を待機するヘルパーで、ステータスポーリング間の遅延（秒）。
- **stream** (*bool*) -

    ストリーミングメソッドでストリーミングレスポンスを要求します。

HTTP `GET` リクエストは、タイムアウト、接続エラー、および HTTP `500`/`502`/`503`/`504` の場合に、指数バックオフ（`0.5s`、`1.0s`）で最大 3 回試行されるまで再試行されます。その他のメソッドは自動的には再試行されません。

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.milvus.collections.create(
        collection_name="my_collection",
        dimension=4,
        metric_type="COSINE",
        index_params=[
            {"field_name": "vector", "index_type": "AUTOINDEX", "metric_type": "COSINE"}
        ],
    )
```
