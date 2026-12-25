---
title: "search() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/search
sidebar_label: "search()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "コレクションに対して近似最近傍ベクトル検索を実行します。 | Cloud"
sidebar_position: 381
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# search()

コレクションに対して近似最近傍ベクトル検索を実行します。

## Request syntax\{#request-syntax}

```python
search(
    collection_name: str,
    data: Sequence[Any],
    anns_field: str | None = None,
    limit: int | None = None,
    filter: str | None = None,
    output_fields: Sequence[str] | None = None,
    search_params: Mapping[str, Any] | None = None,
    partition_names: Sequence[str] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**

    検索を実行する対象のコレクション。
- **data** (*Sequence[Any]*) -

    **[REQUIRED]**

    検索に使用するクエリベクトル、またはクエリベクトルのバッチ。
- **anns_field** (*str | None*) -

    検索対象のベクトルフィールドの名前。省略した場合はコレクションのベクトルフィールドが使用されます。
- **limit** (*int | None*) -

    返される結果数の上限。
- **filter** (*str | None*) -

    検索結果をフィルタリングするために使用されるブールスカラー式。
- **output_fields** (*Sequence[str] | None*) -

    各検索結果とともに返すエンティティフィールド。
- **search_params** (*Mapping[str, Any] | None*) -

    ベクトル検索操作のパラメータ。
- **partition_names** (*Sequence[str] | None*) -

    検索対象とするパーティションの名前。
- **options** -

    Milvus REST操作に渡される追加のキーワード引数。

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
    result = client.milvus.vectors.search(
        collection_name="my_collection",
        data=[[0.1, 0.2, 0.3, 0.4]],
        limit=5,
        output_fields=["text"],
    )
```
