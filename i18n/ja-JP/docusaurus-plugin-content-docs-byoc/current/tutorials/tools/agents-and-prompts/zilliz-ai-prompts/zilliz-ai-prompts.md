---
title: "AI プロンプト | BYOC"
slug: /zilliz-ai-prompts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の AI プロンプトライブラリは、AI 搭載 IDE 向けに厳選されたプロンプトを提供し、AI アシスタントが Zilliz Cloud の機能を正確かつ効率的に実装できるよう支援します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-zilliz-ai-prompts
sidebar_label: "AI プロンプト"
sidebar_position: 16
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-ai-prompts/source.md"

---

import DocCardList from '@theme/DocCardList';

# AI プロンプト

Zilliz Cloud の AI プロンプトライブラリは、AI 搭載 IDE 向けに厳選されたプロンプトを提供し、AI アシスタントが Zilliz Cloud の機能を正確かつ効率的に実装できるよう支援します。

## これらのプロンプトの使用方法\{#how-to-use-these-prompts}

Zilliz Cloud のプロンプトをリポジトリ内のファイルに保存し、チャット時に AI ツールへ含めます。次の表に、各ツールでプロンプトを配置する場所を示します。

| **ツール** | **プロンプトの配置場所** | **参照** |
| --- | --- | --- |
| Claude Code | プロンプトを `CLAUDE.md` ファイルに含めてください。 | [指示とメモリを保存する](https://code.claude.com/docs/en/memory) |
| Cursor | プロンプトをプロジェクトルールに追加してください。 | [プロジェクトルールを設定する](https://docs.cursor.com/en/context/rules) |
| GitHub Copilot | プロンプトをプロジェクト内のファイルに保存し、`#<filename>` を使用して参照してください。 | [Copilot のカスタム指示](https://code.visualstudio.com/docs/copilot/copilot-customization#_custom-instructions) |
| Gemini CLI | プロンプトを `GEMINI.md` ファイルに含めてください。 | [Gemini CLI のコードラボ](https://codelabs.developers.google.com/gemini-cli-hands-on) |

## ベストプラクティス\{#best-practices}

すべての Zilliz Cloud タスクでベースプロンプトを使用してください。

AI ツールに支援してもらいたい作業に合ったモジュールプロンプトを追加してください。

API または SDK を使って開発する場合は、使用するインターフェース（RESTful API、Python SDK、Java SDK、Go SDK、Node.js SDK、Terraform）を AI ツールに伝えてください。

## プロンプト\{#prompts}

<DocCardList />
