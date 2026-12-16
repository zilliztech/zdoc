---
title: "Agents & Prompts | BYOC"
slug: /agents-and-prompts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud Agents and Prompts エコシステムは、自然言語とインテリジェントな支援を活用して、開発者が Zilliz Cloud での構築をより効率的に行えるよう支援する AI 搭載ツールを提供します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-agents-and-prompts
sidebar_label: "Agents & Prompts"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/agents-and-prompts/source.md"

---

import DocCardList from '@theme/DocCardList';

# Agents & Prompts

Zilliz Cloud Agents and Prompts エコシステムは、自然言語とインテリジェントな支援を活用して、開発者が Zilliz Cloud での構築をより効率的に行えるよう支援する AI 搭載ツールを提供します。

## Zilliz Skill\{#zilliz-skill}

Zilliz Skills は、Zilliz Cloud を扱うための専門的な機能を提供する、Claude Code 向けの再利用可能なスキルモジュールです。

**最適な用途:**

- スキル対応のコーディングエージェントでのインタラクティブな開発

- 迅速なプロトタイピングと探索

- Zilliz Cloud の機能の学習

- 自然言語によるワークフロー

**主な機能**

- 12 の機能領域

- 自然言語インターフェース

- スキル対応のコードエージェントとの統合

- 実行時に Zilliz CLI をラップします。

## Zilliz Plugin\{#zilliz-plugin}

自然言語コマンドを通じて、Zilliz Cloud の操作を IDE に直接統合する Claude Code プラグインです。

**最適な用途:**

- Claude Code でのインタラクティブな開発

- 迅速なプロトタイピングと探索

- Zilliz Cloud の機能の学習

- 自然言語によるワークフロー

**主な機能:**

- 14 の機能領域（クラスター、コレクション、ベクトル、インデックスなど）

- 自然言語インターフェース

- Claude Code IDE との統合

- 実行時に Zilliz CLI をラップします

## MCP Server\{#mcp-server}

標準化されたツールを通じて、あらゆる AI エージェントが Zilliz Cloud と連携できるようにする Model Context Protocol サーバーです。

**最適な用途:**

- マルチプラットフォームの AI エージェント統合

- Cursor、VS Code、Claude Desktop、ChatGPT

- プログラムによる AI エージェントワークフロー

- 共有サーバーへのデプロイ

**主な機能:**

- 16 の標準化ツール（control plane + data plane）

- あらゆる MCP 対応 AI アプリケーションで動作

- ローカルまたはサーバーのデプロイモード

- RESTful HTTP トランスポートオプション

## AI Prompts\{#ai-prompts}

AI を活用した IDE 向けに厳選されたプロンプトライブラリで、AI アシスタントが Zilliz Cloud の機能を正しく実装できるよう支援します。

**最適な用途:**

- Claude Code、Cursor、GitHub Copilot、Gemini CLI

- プロジェクト間で一貫した AI 支援

- ドメイン固有のガイダンス（検索、スキーマ設計、マイグレーション）

- チームの標準化

**主な機能:**

- ベースプロンプト + 9つの特化モジュール

- IDE に依存しない（複数のツールで動作）

- リソース計画、料金、検索、インポート、マイグレーション、統合、アクセス制御、スキーマ設計をカバーします。

## 判断マトリックス\{#decision-matrix}

| ツール | 使用する場面 | インストール | 自然言語 |
| --- | --- | --- | --- |
| **Zilliz Skill** | Skill 対応の任意の AI ツールで作業する場合 | `npx skills add` | ✅ 完全サポート |
| **Zilliz Plugin** | Claude Code IDE で作業する場合 | プラグインマーケットプレイス | ✅ 完全サポート |
| **AI Prompts** | 一貫した AI ガイダンスが必要な場合 | プロジェクトファイルにコピー | ✅ AI の動作をガイド |
| **CLI** | スクリプト作成と自動化 | pip install | ❌ コマンドラインのみ |

## 関連ツール\{#related-tools}

- **Zilliz CLI**: スクリプト作成と自動化のためのコマンドラインインターフェースです。詳細については、[Zilliz CLI Reference](/reference/cli/cli/overview) を参照してください。

- **SDKs**: プログラムによるアクセスには、Python、Java、Node.js、Go、Rust を使用できます。詳細については、以下を参照してください。

    - [Python](/reference/python)

    - [Java](/reference/java)

    - [Golang](/reference/go)

    - [Node.js](/reference/nodejs)

    - [Rust](/reference/rust)

    - [RESTful API](/reference/restful)

## はじめに\{#getting-started}

1. **Claude Code ユーザー向け**: Zilliz Plugin から始めます。

1. **その他の AI ツール向け**: Zilliz SKill を追加するか、MCP Server をセットアップします。

1. **任意の IDE 向け**: AI Prompts をプロジェクトに追加します。

## その他\{#whats-more}

<DocCardList />
