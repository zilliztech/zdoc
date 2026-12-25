---
title: "rename() | Cloud"
slug: /cloud-sdk/services/milvus/collections/rename
sidebar_label: "rename()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "コレクションの名前を変更します。必要に応じて、`new_db_name` で指定されたデータベースへ移動します。 | Cloud"
sidebar_position: 328
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# rename()

コレクションの名前を変更します。必要に応じて、`new_db_name` で指定されたデータベースへ移動します。

## Request syntax\{#request-syntax}

```python
rename(
    collection_name: str,
    new_collection_name: str,
    new_db_name: str | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**

    名前を変更するコレクションの名前。
- **new_collection_name** (*str*) -

    **[REQUIRED]**

    コレクションに割り当てる新しい名前。
- **new_db_name** (*str | None*) -

    コレクションの移動先となるデータベースのオプションの名前。
- **options** -

    Milvus REST 操作に渡される追加のキーワード引数。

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
    result = client.milvus.collections.rename(
        collection_name="my_collection",
        new_collection_name="renamed_collection",
    )
```
