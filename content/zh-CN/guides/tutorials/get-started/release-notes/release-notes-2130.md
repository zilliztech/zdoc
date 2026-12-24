---
title: "版本说明书（2025/02/07） | Cloud"
slug: /release-notes-2130
sidebar_label: "2025/02/07"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud 现已支持 Milvus 2.5.x 相关特性。本次发布在语义检索的基础上引入了全文搜索能力。通过对 BM25 及稀疏向量的支持，为您提供更好地检索和存储性能。全文搜索功能允许您在搜索请求中直接传入查询文本，而无须提前将其转换成对应的向量表示。另外，本次更新针对上传大量小文件导致的性能问题做了性能优化。 | Cloud"
type: origin
token: zh-release-notes-2130
sidebar_position: 20
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/release-notes-2130/source.md"
displayed_sidebar: releasesSidebar

---

# 版本说明书（2025/02/07）

Zilliz Cloud 现已支持 Milvus 2.5.x 相关特性。本次发布在语义检索的基础上引入了全文搜索能力。通过对 BM25 及稀疏向量的支持，为您提供更好地检索和存储性能。全文搜索功能允许您在搜索请求中直接传入查询文本，而无须提前将其转换成对应的向量表示。另外，本次更新针对上传大量小文件导致的性能问题做了性能优化。

## Milvus 兼容性\{#milvus-compatibility}

本次发布后创建的所有集群均兼容 **Milvus v2.4.x**。

升级集群后，您即可使用 **Milvus v2.5.x** 的新功能。要了解这些功能，请在 Zilliz Cloud 控制台的**集群详情**页面单击**试用公测版新功能**。

![C9L6b0vgpodxLHxVBF7cZgoCn2d](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/c9l6b0vgpodxlhxvbf7czgocn2d.png "C9L6b0vgpodxLHxVBF7cZgoCn2d")

## Zilliz Cloud 现已支持 Milvus 2.5，引入全文搜索能力\{#zilliz-cloud-now-supports-milvus-25-in-public-preview-introducing-full-text-search}

Zilliz Cloud 集群兼容 **Milvus v2.5.x**，引入了一个重要的新功能：**全文搜索**。该功能与关键字搜索类似，允许您通过查找其中的特定单词或短语来查找文档，如同您在Google上进行搜索。该功能补充了我们现有的语义搜索功能，弥补了专注基于语义搜索的不足，可以更加精准的匹配文档中的关键词。

该功能基于**业界标准的 BM25 算法**实现，并结合**稀疏向量**对文档的相似性进行评分，为您提供更好地检索和存储性能。简单来说，一个稀疏向量如同表格中的一行记录，该记录中的大多数单元格为空，只有少多单元格中包含数据。使用稀疏向量来表示文本，能够让语义检索更有效率。这也契合了 Milvus 使用基于向量进行检索的核心思想。

在 Milvus 中引入全文搜索能力，可以让**您直接插入和查询文本，而无须提前将其转换成对应的向量表示**。这也让 Zilliz Cloud 向全功能非结构化数据处理平台的努力更进了一步。

关于全文搜索的相关功能介绍，可以参考[全文搜索](./full-text-search)。

## 其它功能增强\{#enhancements}

**支持大规模小文件导入**：针对数据导入时上传大量小文件的场景进行了专门性能优化，保证了高效快捷的数据导入体验。
