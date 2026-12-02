---
title: "Rust SDK リファレンス | Cloud"
displayed_sidebar: rustSidebar
slug: /rust
sidebar_label: "概要"
sidebar_position: 6
beta: FALSE
notebook: FALSE
---

# Rust SDK リファレンス

[milvus-sdk-rust](https://github.com/milvus-io/milvus-sdk-rust) は、Milvus と Zilliz Cloud の公式 Rust SDK です。ベクトル類似検索、メタデータフィルタリング、コレクション、インデックス、ユーザーの包括的な管理のための非同期 V2 クライアントを提供します。

## 機能

- **非同期ファーストクライアント** — ビルダースタイルの `ConnectConfig` で `ClientV2` を作成します。操作は Rust の Future を返します。
- **ベクトル操作** — 類似検索、関数チェーンを使用したハイブリッド検索、リランカー、フィルターテンプレート
- **データ管理** — スカラーフィルターとイテレーターを使用した挿入、アップサート、削除、クエリ
- **スキーマの柔軟性** — 動的フィールド、構造体フィールド、マルチテナンシー用の関数
- **一括操作** — オブジェクトストレージ、ボリューム、インポートジョブ管理を使用したサーバー側一括インポート
- **エンタープライズ機能** — RBAC、特権グループ、スナップショット、データベース、ファイルリソース

## インストール

```bash
cargo add milvus-sdk-rust
```

**要件：** Rust 1.86 以上

## クイックスタート

クラスターの **Connect** カードからパブリックエンドポイントをコピーし、トークンとして API キーまたはクラスター認証情報を使用します。

```rust
use milvus::v2::prelude::*;

#[tokio::main]
async fn main() -> Result<()> {
    let client = ClientV2::new(
        &ConnectConfig::new()
            .uri("YOUR_CLUSTER_ENDPOINT")
            .token("YOUR_CLUSTER_TOKEN"),
    )
    .await?;

    let collections = client
        .list_collections(ListCollectionsRequest::builder().build()?)
        .await?;
    println!("{:?}", collections);

    Ok(())
}
```

import DocCardList from '@theme/DocCardList';

<DocCardList />
