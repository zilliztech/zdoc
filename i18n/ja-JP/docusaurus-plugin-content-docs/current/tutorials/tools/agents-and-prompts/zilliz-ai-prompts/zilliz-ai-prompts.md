---
title: "AI プロンプト | Cloud"
slug: /zilliz-ai-prompts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud AI プロンプトライブラリは、AI 搭載 IDE 向けに厳選されたプロンプトを提供し、AI アシスタントが Zilliz Cloud の機能を正確かつ効率的に実装できるよう支援します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-ai-prompts
sidebar_label: "AI プロンプト"
sidebar_position: 16
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-ai-prompts/source.md"

---

import DocCardList from '@theme/DocCardList';

# AI プロンプト

Zilliz Cloud AI プロンプトライブラリは、AI 搭載 IDE 向けに厳選されたプロンプトを提供し、AI アシスタントが Zilliz Cloud の機能を正確かつ効率的に実装できるよう支援します。

## これらのプロンプトの使用方法\{#how-to-use-these-prompts}

Zilliz Cloud のプロンプトをリポジトリ内のファイルに保存し、チャット時に AI ツールに含めます。次の表は、さまざまなツールでプロンプトを配置する場所を示しています。

| **ツール** | **プロンプトの配置場所** | **参照** |
| --- | --- | --- |
| Claude Code | `CLAUDE.md` ファイルにプロンプトを含めます。 | [指示とメモリを保存する](https://code.claude.com/docs/en/memory) |
| Cursor | プロジェクトルールにプロンプトを追加します。 | [プロジェクトルールを設定する](https://docs.cursor.com/en/context/rules) |
| GitHub Copilot | プロンプトをプロジェクト内のファイルに保存し、`#<filename>` を使用して参照します。 | [Copilot のカスタム指示](https://code.visualstudio.com/docs/copilot/copilot-customization#_custom-instructions) |
| Gemini CLI | `GEMINI.md` ファイルにプロンプトを含めます。 | [Gemini CLI の Codelab](https://codelabs.developers.google.com/gemini-cli-hands-on) |

## ベストプラクティス\{#best-practices}

すべての Zilliz Cloud タスクには、基本プロンプトを使用します。

AI ツールに支援を依頼するジョブに一致するモジュールプロンプトを追加します。

API または SDK を使用して開発する場合は、使用するインターフェース（RESTful API、Python SDK、Java SDK、Go SDK、Node.js SDK、Terraform）を AI ツールに伝えます。

## プロンプト\{#prompts}

<DocCardList />
