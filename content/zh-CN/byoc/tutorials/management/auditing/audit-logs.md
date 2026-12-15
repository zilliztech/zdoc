---
title: "VectorDB 审计日志 | BYOC"
slug: /audit-logs
sidebar_label: "VectorDB 审计日志"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "要追查一次搜索、查询，或确认谁修改了 Collection、索引或数据，可以查看集群的 VectorDB 审计日志。本文介绍如何将审计日志转发到阿里云对象存储（OSS），并在存储桶中找到某次操作的记录。 | BYOC"
type: origin
token: zh-audit-logs
sidebar_position: 97
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/audit-logs/source.md"
displayed_sidebar: default

---

import Procedures from '@site/src/components/Procedures';

# VectorDB 审计日志

要追查一次搜索、查询，或确认谁修改了 Collection、索引或数据，可以查看集群的 VectorDB 审计日志。本文介绍如何将审计日志转发到阿里云对象存储（OSS），并在存储桶中找到某次操作的记录。

如果要查的是集群备份、恢复或迁移等管理操作，请查看[平台审计日志](./view-activities)。

## 开始之前\{#before-you-start}

- <strong>集群和套餐。</strong>使用企业版或更高套餐项目中运行的 Dedicated 集群。现有集群须使用 Milvus 2.5.x 或更高版本。

- <strong>账号权限。</strong>使用有权管理目标集群的 **Organization Owner** 或 **Project Admin** 账号，并确认可以使用该项目的存储集成。

- <strong>日志选择。</strong>同一集群的审计日志和访问日志只能启用一种。若已启用访问日志，请先确定需要保留哪一种。慢日志可以独立配置。

<strong>BYOC 项目：</strong>审计日志会写入您为数据面配置的对象存储。如需启用或配置审计日志，请[联系支持团队](https://support.zilliz.com.cn/hc/zh-cn/requests/new)。

## 确认日志已送达\{#verify-that-logs-arrive}

<Procedures>

1. 在审计日志启用后，对已有 Collection 执行一次查询，记下集群 ID、操作时间和 Collection 名称。

1. 打开接收审计日志的存储桶，在目标目录中查看新写入的日志文件。按集群、操作时间和操作类型找到这次查询的记录，即可确认日志已送达。

</Procedures>

支持的操作和字段含义见[VectorDB 审计日志参考](./audit-logs-ref)。

## 常见问题\{#faq}

- **为什么无法配置审计日志？**

    确认集群正在运行，项目套餐、集群类型和账号权限满足“开始之前”列出的条件。如果集群已启用访问日志，请先检查是否仍需保留访问日志。

- **为什么在存储桶中找不到日志？**

    先查看**审计日志**卡片上的状态和错误提示。确认目标操作发生在启用审计日志之后，再核对存储桶、目录以及写入权限。如果仍未找到，请将集群 ID、操作时间和错误提示提供给[支持团队](https://support.zilliz.com.cn/hc/zh-cn/requests/new)。
