---
title: "Agents & Prompts | Cloud"
slug: /agents-and-prompts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の Agents and Prompts エコシステムは、自然言語とインテリジェントな支援を通じて、開発者が Zilliz Cloud を使った開発をより効率的に行えるよう支援する AI 搭載ツールを提供します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-agents-and-prompts
sidebar_label: "Agents & Prompts"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/agents-and-prompts/source.md"

---

import DocCardList from '@theme/DocCardList';

# Agents & Prompts

Zilliz Cloud の Agents and Prompts エコシステムは、自然言語とインテリジェントな支援を通じて、開発者が Zilliz Cloud を使った開発をより効率的に行えるよう支援する AI 搭載ツールを提供します。

## Zilliz Skill\{#zilliz-skill}

Zilliz Skills は Claude Code 向けの再利用可能なスキルモジュールで、Zilliz Cloud を扱うための特化した機能を提供します。

**最適な用途:**

- スキル対応コーディングエージェントでのインタラクティブな開発

- 迅速なプロトタイピングと探索

- Zilliz Cloud 機能の学習

- 自然言語ワークフロー

**主な機能**

- 12 の機能領域

- 自然言語インターフェース

- スキル対応コードエージェントとの統合

- 実行のために Zilliz CLI をラップします。

## Zilliz Plugin\{#zilliz-plugin}

自然言語コマンドを使って、Zilliz Cloud の操作を IDE に直接取り込む Claude Code プラグインです。

**最適な用途:**

- Claude Code でのインタラクティブな開発

- 迅速なプロトタイピングと探索

- Zilliz Cloud 機能の学習

- 自然言語ワークフロー

**主な機能:**

- 14 の機能領域（クラスター、コレクション、ベクトル、インデックスなど）

- 自然言語インターフェース

- Claude Code IDE との統合

- 実行のために Zilliz CLI をラップします。

## MCP Server\{#mcp-server}

任意の AI エージェントが標準化されたツールを通じて Zilliz Cloud とやり取りできるようにする Model Context Protocol サーバーです。

**最適な用途:**

- マルチプラットフォーム AI エージェント統合

- Cursor、VS Code、Claude Desktop、ChatGPT

- プログラムによる AI エージェントワークフロー

- 共有サーバーへのデプロイ

**主な機能:**

- 16 の標準化ツール（control plane + data plane）

- あらゆる MCP 対応 AI アプリケーションで動作します。

- ローカルまたはサーバーへのデプロイモード

- RESTful HTTP トランスポートオプション

## AI Prompts\{#ai-prompts}

AI 搭載 IDE 向けに厳選されたプロンプトライブラリで、AI アシスタントが Zilliz Cloud の機能を正しく実装できるよう支援します。

**最適な用途:**

- Claude Code、Cursor、GitHub Copilot、Gemini CLI

- プロジェクト間で一貫した AI 支援

- ドメイン固有のガイダンス（検索、スキーマ設計、マイグレーション）

- チーム標準化

**主な機能:**

- ベースプロンプト + 9つの特化モジュール

- IDE 非依存（複数のツールで動作）

- リソース計画、料金、検索、インポート、マイグレーション、統合、アクセス制御、スキーマ設計をカバーします

## 判断マトリクス\{#decision-matrix}

| ツール | 使用する場合 | インストール | 自然言語 |
| --- | --- | --- | --- |
| **Zilliz Skill** | 任意の Skill 対応 AI ツールで作業するとき | `npx skills add` | ✅ フルサポート |
| **Zilliz Plugin** | Claude Code IDE で作業するとき | Plugin marketplace | ✅ フルサポート |
| **AI Prompts** | 一貫した AI ガイダンスが必要なとき | プロジェクトファイルにコピー | ✅ AI の動作をガイド |
| **CLI** | スクリプト作成と自動化 | pip install | ❌ コマンドラインのみ |

## 関連ツール\{#related-tools}

- **Zilliz CLI**: スクリプト作成と自動化のためのコマンドラインインターフェースです。詳細については、[Zilliz CLI Reference](/reference/cli/cli/overview) を参照してください。

- **SDKs**: プログラムによるアクセスに使用する Python、Java、Node.js、Go、Rust です。詳細については、以下を参照してください。

    - [Python](/reference/python)

    - [Java](/reference/java)

    - [Golang](/reference/go)

    - [Node.js](/reference/nodejs)

    - [Rust](/reference/rust)

    - [RESTful API](/reference/restful)

## はじめに\{#getting-started}

1. **Claude Code ユーザー向け**: Zilliz Plugin から始めてください

1. **その他の AI ツール向け**: Zilliz SKill を追加するか、MCP Server をセットアップしてください

1. **任意の IDE 向け**: AI Prompts をプロジェクトに追加してください

## さらに詳しく\{#whats-more}

<DocCardList />
