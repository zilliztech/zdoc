---
title: "エージェントとプロンプト | Cloud"
slug: /agents-and-prompts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud のエージェントとプロンプトのエコシステムは、自然言語とインテリジェントな支援を活用して、開発者が Zilliz Cloud での構築をより効率的に行えるようにする AI を活用したツールを提供します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-agents-and-prompts
sidebar_label: "エージェントとプロンプト"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/agents-and-prompts/source.md"

---

import DocCardList from '@theme/DocCardList';

# エージェントとプロンプト

Zilliz Cloud のエージェントとプロンプトのエコシステムは、自然言語とインテリジェントな支援を活用して、開発者が Zilliz Cloud での構築をより効率的に行えるようにする AI を活用したツールを提供します。

## Zilliz Skill\{#zilliz-skill}

Zilliz Skills は、Claude Code 用の再利用可能なスキルモジュールで、Zilliz Cloud を利用するための専門的な機能を提供します。

**最適な用途：**

- スキル対応のコーディングエージェントでの対話型開発

- 迅速なプロトタイピングと探索

- Zilliz Cloud の機能の学習

- 自然言語ワークフロー

**主な機能**

- 12 の機能領域

- 自然言語インターフェース

- スキル対応のコードエージェントとの統合

- 実行には Zilliz CLI をラップします。

## Zilliz Plugin\{#zilliz-plugin}

自然言語コマンドを使用して、Zilliz Cloud の操作を IDE 内で直接行えるようにする Claude Code プラグインです。

**最適な用途：**

- Claude Code での対話型開発

- 迅速なプロトタイピングと探索

- Zilliz Cloud の機能の学習

- 自然言語ワークフロー

**主な機能：**

- 14 の機能領域（クラスター、コレクション、ベクトル、インデックスなど）

- 自然言語インターフェース

- Claude Code IDE との統合

- 実行には Zilliz CLI をラップします。

## MCP Server\{#mcp-server}

標準化されたツールを通じて、任意の AI エージェントが Zilliz Cloud と連携できるようにする Model Context Protocol サーバーです。

**最適な用途：**

- マルチプラットフォームの AI エージェント統合

- Cursor、VS Code、Claude Desktop、ChatGPT

- プログラムによる AI エージェントワークフロー

- 共有サーバーデプロイ

**主な機能：**

- 16 の標準化されたツール（コントロールプレーン + データプレーン）

- 任意の MCP 対応 AI アプリケーションで動作

- ローカルまたはサーバーでのデプロイモード

- RESTful HTTP トランスポートオプション

## AI Prompts\{#ai-prompts}

AI を活用した IDE 向けの厳選されたプロンプトライブラリで、AI アシスタントが Zilliz Cloud の機能を正しく実装できるようにします。

**最適な用途：**

- Claude Code、Cursor、GitHub Copilot、Gemini CLI

- プロジェクト間で一貫した AI 支援

- ドメイン固有のガイダンス（検索、スキーマ設計、移行）

- チームの標準化

**主な機能：**

- ベースプロンプト + 9 の専門モジュール

- IDE 非依存（複数のツールで動作）

- リソース計画、料金、検索、インポート、移行、統合、アクセス制御、スキーマ設計をカバーします。

## Decision Matrix\{#decision-matrix}

| ツール | 使用する場合 | インストール | 自然言語 |
| --- | --- | --- | --- |
| **Zilliz Skill** | スキル対応の任意の AI ツールで作業する場合 | `npx skills add` | ✅ 完全サポート |
| **Zilliz Plugin** | Claude Code IDE で作業する場合 | プラグインマーケットプレイス | ✅ 完全サポート |
| **AI Prompts** | 一貫した AI ガイダンスが必要な場合 | プロジェクトファイルにコピー | ✅ AI の動作をガイド |
| **CLI** | スクリプト作成と自動化 | pip install | ❌ コマンドラインのみ |

## Related Tools\{#related-tools}

- **Zilliz CLI**: スクリプト作成と自動化のためのコマンドラインインターフェースです。詳細は、[Zilliz CLI Reference](/reference/cli/cli/overview) を参照してください。

- **SDKs**: プログラムによるアクセスのための Python、Java、Node.js、Go、Rust です。詳細は、以下を参照してください。

    - [Python](/reference/python)

    - [Java](/reference/java)

    - [Golang](/reference/go)

    - [Node.js](/reference/nodejs)

    - [Rust](/reference/rust)

    - [RESTful API](/reference/restful)

## Getting Started\{#getting-started}

1. **Claude Code ユーザーの場合：** Zilliz Plugin から始めます。

1. **他の AI ツールの場合：** Zilliz SKill を追加するか、MCP Server を設定します。

1. **任意の IDE の場合：** プロジェクトに AI Prompts を追加します。

## What's more\{#whats-more}

<DocCardList />
