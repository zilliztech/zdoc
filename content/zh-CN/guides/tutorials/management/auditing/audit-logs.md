---
title: "VectorDB 审计日志 | Cloud"
slug: /audit-logs
sidebar_label: "VectorDB 审计日志"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "要追查一次搜索、查询，或确认谁修改了 Collection、索引或数据，可以查看集群的 VectorDB 审计日志。本文介绍如何将审计日志转发到阿里云对象存储（OSS），并在存储桶中找到某次操作的记录。 | Cloud"
type: origin
token: zh-audit-logs
sidebar_position: 97
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/audit-logs/source.md"
displayed_sidebar: default

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# VectorDB 审计日志

要追查一次搜索、查询，或确认谁修改了 Collection、索引或数据，可以查看集群的 VectorDB 审计日志。本文介绍如何将审计日志转发到阿里云对象存储（OSS），并在存储桶中找到某次操作的记录。

如果要查的是集群备份、恢复或迁移等管理操作，请查看[平台审计日志](./view-activities)。

## 开始之前\{#before-you-start}

- <strong>集群和套餐。</strong>使用企业版或更高套餐项目中运行的 Dedicated 集群。现有集群须使用 Milvus 2.5.x 或更高版本。

- <strong>账号权限。</strong>使用有权管理目标集群的 **Organization Owner** 或 **Project Admin** 账号，并确认可以使用该项目的存储集成。

- <strong>日志选择。</strong>同一集群的审计日志和访问日志只能启用一种。若已启用访问日志，请先确定需要保留哪一种。慢日志可以独立配置。

| 投递目标 | 如何准备 |
| --- | --- |
| 将审计日志保存到 OSS 存储桶 | 在集群所属项目中，为集群所在地域配置[阿里云 OSS 存储集成](./integrate-with-alibaba-cloud-oss)，并为该集成授予写入目标存储桶的权限。 |
| 将审计日志直接发送到 HTTPS 服务 | 本文所述的阿里云杭州集群在**审计日志设置**中仅提供 OSS 存储集成，无法在此选择 HTTPS Endpoint。 |

## 启用审计日志转发\{#enable-audit-log-forwarding}

启用审计日志可能影响集群的查询和写入性能，并产生审计日志 CU 费用。开启前请参阅[审计日志费用](./audit-log-cost)。

<Supademo id="cmwyn42o407uuqm7rk7qgsr4v" title=""  />

<Procedures>

1. 登录[Zilliz Cloud 控制台](https://cloud.zilliz.com.cn/login)，打开项目，选择目标集群。

1. 打开**日志**页签，在**审计日志**卡片上点击**配置**。

1. 在**审计日志设置**中，展开**存储集成**，选择已准备好的 OSS 集成。如果列表中没有所需集成，可点击**添加新配置**。

1. 在**转发路径**中填写存储桶内用于存放审计日志的目录，例如 `audit-logs/`。确认集成和路径后，点击**保存**。

1. 返回**审计日志**卡片查看状态。待审计日志启用后，按下节步骤验证实际投递。

</Procedures>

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
