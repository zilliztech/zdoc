---
title: "Zilliz Claude Code Plugin の使用例 | BYOC"
slug: /zilliz-plugin-examples
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、自然言語を使用してインフラストラクチャをプロビジョニングし、データ操作を実行し、クラスター間でデータをバックアップおよびリストアし、クラスターのセキュリティを確保するためのアクセス制御を実装するその他の例を紹介します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-zilliz-plugin-examples
sidebar_label: "その他の使用例"
sidebar_position: 9
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-plugin-examples/source.md"

---

# Zilliz Claude Code Plugin の使用例

このガイドでは、自然言語を使用してインフラストラクチャをプロビジョニングし、データ操作を実行し、クラスター間でデータをバックアップおよびリストアし、クラスターのセキュリティを確保するためのアクセス制御を実装するその他の例を紹介します。

## 例 1: インフラストラクチャのプロビジョニング\{#example-1-infrastructure-provisioning}

**シナリオ**: 新しい Zilliz Cloud 環境をセットアップします。

```plaintext
You: "Create a serverless cluster called dev-cluster in us-east-1"
Plugin: Creates the cluster

You: "Create a database called my_app"
Plugin: Creates database

You: "Create a collection called products with 768-dimension vectors and fields: id, name, price"
Plugin: Creates collection with schema
```

## 例 2: データ操作のワークフロー\{#example-2-data-operations-workflow}

**シナリオ**: データを挿入し、検索を実行します。

```plaintext
You: "Insert 100 product vectors from my CSV file"
Plugin: Processes bulk insert

You: "Create an IVF_FLAT index on the products collection"
Plugin: Creates index

You: "Search for 5 similar products to vector [0.1, 0.2, ...]"
Plugin: Executes vector search and returns results
```

## 例 3: バックアップとリストア\{#example-3-backup-and-restore}

**シナリオ**: 自動バックアップを設定します。

```plaintext
You: "Create a backup policy for my production cluster with daily backups and 7-day retention"
Plugin: Configures backup policy

You: "Create a backup of the users collection right now"
Plugin: Initiates manual backup

You: "Restore the users collection from yesterday's backup"
Plugin: Restores from backup
```

## 例 4: アクセス制御\{#example-4-access-control}

**シナリオ**: チームメンバー向けに RBAC を設定します。

```plaintext
You: "Create a role called analyst with read-only access to the analytics collection"
Plugin: Creates role with privileges

You: "Create a user alice@company.com and assign the analyst role"
Plugin: Creates user and assigns role
```

その他の例については、[Zilliz CLI reference](/reference/cli/cli/overview) のドキュメントを参照してください。
