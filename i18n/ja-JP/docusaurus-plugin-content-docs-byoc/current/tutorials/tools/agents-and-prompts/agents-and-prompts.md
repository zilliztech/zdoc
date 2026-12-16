---
title: "Agents & Prompts | BYOC"
slug: /agents-and-prompts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の Agents and Prompts エコシステムは、自然言語とインテリジェントな支援を通じて、開発者が Zilliz Cloud を使った開発をより効率的に行えるよう支援する AI 搭載ツールを提供します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-agents-and-prompts
sidebar_label: "Agents & Prompts"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/agents-and-prompts/source.md"

---

import DocCardList from '@theme/DocCardList';

# Agents & Prompts

Zilliz Cloud の Agents and Prompts エコシステムは、自然言語とインテリジェントな支援を通じて、開発者が Zilliz Cloud を使った開発をより効率的に行えるよう支援する AI 搭載ツールを提供します。

## Zilliz Skill\{#zilliz-skill}

Zilliz Skills は、Zilliz Cloud を扱うための特化した機能を提供する、Claude Code 向けの再利用可能なスキルモジュールです。

**最適な用途：**

- スキル互換コーディングエージェントでの対話型開発

- 迅速なプロトタイピングと探索

- Zilliz Cloud 機能の学習

- 自然言語ワークフロー

**主な機能**

- 12 の機能領域

- 自然言語インターフェース

- スキル互換コードエージェントとの統合

- 実行のために Zilliz CLI をラップします。

## Zilliz Plugin\{#zilliz-plugin}

自然言語コマンドで Zilliz Cloud の操作を IDE に直接取り込む Claude Code プラグインです。

**最適な用途：**

- Claude Code での対話型開発

- 迅速なプロトタイピングと探索

- Zilliz Cloud 機能の学習

- 自然言語ワークフロー

**主な機能：**

- 14 の機能領域（クラスター、コレクション、ベクトル、インデックスなど）

- 自然言語インターフェース

- Claude Code IDE との統合

- 実行のために Zilliz CLI をラップします。

## MCP Server\{#mcp-server}

標準化されたツールを通じて、任意の AI エージェントが Zilliz Cloud と対話できるようにする Model Context Protocol サーバーです。

**最適な用途：**

- マルチプラットフォーム AI エージェント統合

- Cursor、VS Code、Claude Desktop、ChatGPT

- プログラムによる AI エージェントワークフロー

- 共有サーバーへのデプロイ

**主な機能：**

- 16 個の標準化ツール（control plane + data plane）

- 任意の MCP 互換 AI アプリケーションで動作します。

- ローカルまたはサーバーへのデプロイモード

- RESTful HTTP トランスポートオプション

## AI Prompts\{#ai-prompts}

AI 搭載 IDE 向けの厳選されたプロンプトライブラリで、AI アシスタントが Zilliz Cloud の機能を正しく実装できるよう支援します。

**最適な用途：**

- Claude Code、Cursor、GitHub Copilot、Gemini CLI

- プロジェクト間で一貫した AI 支援

- ドメイン固有のガイダンス（検索、スキーマ設計、マイグレーション）

- チームの標準化

**主な機能：**

- ベースプロンプト + 9つの特化モジュール

- IDE 非依存（複数のツールで動作）

- リソース計画、料金、検索、インポート、マイグレーション、統合、アクセス制御、スキーマ設計をカバーします。

## 判断マトリクス\{#decision-matrix}

| ツール | 使用する場合 | インストール | 自然言語 |
| --- | --- | --- | --- |
| **Zilliz Skill** | 任意のスキル互換 AI ツールで作業する場合 | `npx skills add` | ✅ 完全対応 |
| **Zilliz Plugin** | Claude Code IDE で作業する場合 | プラグインマーケットプレイス | ✅ 完全対応 |
| **AI Prompts** | 一貫した AI ガイダンスが必要な場合 | プロジェクトファイルにコピー | ✅ AI の動作をガイド |
| **CLI** | スクリプト作成と自動化 | pip install | ❌ コマンドラインのみ |

## 関連ツール\{#related-tools}

- **Zilliz CLI**: スクリプト作成と自動化のためのコマンドラインインターフェースです。詳細については、[Zilliz CLI Reference](/reference/cli/cli/overview) を参照してください。

- **SDKs**: プログラムからアクセスするための Python、Java、Node.js、Go、Rust です。詳細については、以下を参照してください。

    - [Python](/reference/python)

    - [Java](/reference/java)

    - [Golang](/reference/go)

    - [Node.js](/reference/nodejs)

    - [Rust](/reference/rust)

    - [RESTful API](/reference/restful)

## はじめに\{#getting-started}

1. **Claude Code ユーザー向け**: Zilliz Plugin から始めてください。

1. **その他の AI ツール向け**: Zilliz SKill を追加するか、MCP Server をセットアップしてください。

1. **任意の IDE 向け**: AI Prompts をプロジェクトに追加してください。

## そのほか\{#whats-more}

<DocCardList />
