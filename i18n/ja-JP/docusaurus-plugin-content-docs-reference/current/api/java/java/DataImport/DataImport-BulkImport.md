---
title: "BulkImportUtils | Java"
slug: /java/java/DataImport-BulkImport
sidebar_label: "BulkImportUtils"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "BulkImportUtils の静的メソッドを使用して、一括インポートジョブを管理します。 | Java"
type: docx
token: NIm8dRx2Aozt4Qxv1Q6cAm3Fn97
sidebar_position: 1
keywords: 
  - 最近傍検索
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - zilliz
  - zilliz cloud
  - クラウド
  - BulkImportUtils
  - javaV230
displayed_sidebar: javaSidebar

---

# BulkImportUtils

`io.milvus.bulkwriter.restful.BulkImportUtils` の静的メソッドを使用して、一括インポートジョブを管理します。

プロジェクトに `milvus-sdk-java-bulkwriter` の依存関係を追加します。各メソッドは、URL とリクエストオブジェクトを受け取ります。

## メソッド\{#methods}

- [bulkImport()](./BulkImport-bulkImport) は、インポートジョブを開始します。
- [getImportProgress()](./BulkImport-getImportProgress) は、ジョブのステータスを確認します。
- [listImportJobs()](./BulkImport-listImportJobs) は、インポートジョブを一覧表示します。
- [commitImport()](./BulkImport-commitImport) は、ステージングされたインポートをコミットします。
- [abortImport()](./BulkImport-abortImport) は、インポートをキャンセルします。
