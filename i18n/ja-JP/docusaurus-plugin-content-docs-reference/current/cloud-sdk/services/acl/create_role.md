---
title: "create_role() | Cloud"
slug: /cloud-sdk/services/acl/create_role
sidebar_label: "create_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ロール名、ポリシー、および任意の説明を指定して /v2/roles に POST リクエストを送信し、プロジェクトにスコープを限定したカスタム ACL ロールを作成します。 | Cloud"
sidebar_position: 7
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_role()

ロール名、ポリシー、および任意の説明を指定して /v2/roles に POST リクエストを送信し、プロジェクトにスコープを限定したカスタム ACL ロールを作成します。

## Request syntax\{#request-syntax}

```python
create_role(
    project_id: str,
    role_name: str,
    policies: Sequence[Mapping[str, Any]],
    description: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    カスタムロールを作成する Zilliz Cloud プロジェクトの識別子。
- **role_name** (*str*) -

    **[REQUIRED]**

    作成するカスタム ACL ロールの名前。
- **policies** (*Sequence[Mapping[str, Any]]*) -

    **[REQUIRED]**

    カスタムロールにアタッチするポリシーステートメント。
- **description** (*str | None*) -

    カスタム ACL ロールの説明（省略可能）。
- **kwargs** -

    基盤となるクライアントまたは操作に渡される追加のキーワード引数。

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
    result = client.acl.create_role(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        role_name="my-role",
        policies=[{"resourceType": "project", "resources": ["*"], "privileges": ["view"]}],
    )
```
