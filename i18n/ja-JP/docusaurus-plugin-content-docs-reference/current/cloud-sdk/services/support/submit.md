---
title: "submit() | Cloud"
slug: /cloud-sdk/services/support/submit
sidebar_label: "submit()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "シークレットをリダクションしたうえで、Zilliz Cloudサポートチケットを（認証済みまたは匿名で）送信します。 | Cloud"
sidebar_position: 510
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# submit()

シークレットをリダクションしたうえで、Zilliz Cloudサポートチケットを（認証済みまたは匿名で）送信します。

## Request syntax\{#request-syntax}

```python
submit(
    title: str,
    description: str,
    email: str | None = None,
    attachments: Sequence[AttachmentInput] | None = None,
    cluster_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    source: str | None = None,
    include_trace: bool = True,
    dry_run: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> SupportTicketResult
```

**PARAMETERS:**

- **title** (*str*) -

    **[REQUIRED]**

    問題の短い概要。チケットのタイトルとして使用されます。
- **description** (*str*) -

    **[REQUIRED]**

    リソースのオプションの説明。
- **email** (*str | None*) -

    組織メンバーのメールアドレス。
- **attachments** (*Sequence[AttachmentInput] | None*) -

    `attachments` 引数。
- **cluster_id** (*str | None*) -

    クラスタの識別子。
- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    クラウドリージョンの識別子（例：`aws-us-west-2`）。
- **source** (*str | None*) -

    アップロードするローカルファイルまたはディレクトリ。
- **include_trace** (*bool*) -

    チケットに診断トレースログを添付します。デフォルトは `true` です。
- **dry_run** (*bool*) -

    `dry_run` 引数。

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

*SupportTicketResult*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.support.submit(
        title="",
        description="Created from the Python SDK.",
    )
```
