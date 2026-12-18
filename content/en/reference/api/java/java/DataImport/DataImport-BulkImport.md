---
title: "BulkImportUtils | Java"
slug: /java/java/DataImport-BulkImport
sidebar_label: "BulkImportUtils"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Use the static methods of BulkImportUtils to manage bulk import jobs. | Java"
type: docx
token: NIm8dRx2Aozt4Qxv1Q6cAm3Fn97
sidebar_position: 1
keywords: 
  - nearest neighbor search
  - Agentic RAG
  - rag llm architecture
  - private llms
  - zilliz
  - zilliz cloud
  - cloud
  - BulkImportUtils
  - javaV230
displayed_sidebar: javaSidebar

---

# BulkImportUtils

Use the static methods of `io.milvus.bulkwriter.restful.BulkImportUtils` to manage bulk import jobs.

Add the `milvus-sdk-java-bulkwriter` dependency to your project. Each method takes a URL and a request object.

## Methods\{#methods}

- [bulkImport()](./BulkImport-bulkImport) starts an import job.
- [getImportProgress()](./BulkImport-getImportProgress) checks the status of a job.
- [listImportJobs()](./BulkImport-listImportJobs) lists import jobs.
- [commitImport()](./BulkImport-commitImport) commits a staged import.
- [abortImport()](./BulkImport-abortImport) cancels an import.
