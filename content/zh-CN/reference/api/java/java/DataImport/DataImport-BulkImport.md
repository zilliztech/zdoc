---
title: "BulkImportUtils | Java"
slug: /java/java/DataImport-BulkImport
sidebar_label: "BulkImportUtils"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "使用 BulkImportUtils 的静态方法管理批量导入任务。 | Java"
type: docx
token: NIm8dRx2Aozt4Qxv1Q6cAm3Fn97
sidebar_position: 1
keywords: 
  - 最近邻搜索
  - 智能体 RAG
  - RAG LLM 架构
  - 私有 LLM
  - Zilliz
  - Zilliz Cloud
  - 云
  - BulkImportUtils
  - javaV230
displayed_sidebar: javaSidebar

---

# BulkImportUtils

使用 `io.milvus.bulkwriter.restful.BulkImportUtils` 的静态方法管理批量导入任务。

将 `milvus-sdk-java-bulkwriter` 依赖项添加到您的项目。每个方法接受一个 URL 和一个请求对象。

## 方法\{#methods}

- [bulkImport()](./BulkImport-bulkImport) 启动导入任务。
- [getImportProgress()](./BulkImport-getImportProgress) 检查任务的状态。
- [listImportJobs()](./BulkImport-listImportJobs) 列出导入任务。
- [commitImport()](./BulkImport-commitImport) 提交已暂存的导入。
- [abortImport()](./BulkImport-abortImport) 取消导入。
