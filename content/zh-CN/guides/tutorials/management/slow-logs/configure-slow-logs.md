---
title: "配置慢查询日志 | Cloud"
slug: /configure-slow-logs
sidebar_label: "配置慢查询日志"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "要排查哪些搜索或查询耗时较长，可以为集群设置执行耗时阈值。Zilliz Cloud 会将耗时达到或超过阈值的 Search、HybridSearch 和 Query 请求记录转发到指定的 OSS 目录，供您分析。 | Cloud"
type: origin
token: zh-configure-slow-logs
sidebar_position: 103
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/configure-slow-logs/source.md"
displayed_sidebar: default

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 配置慢查询日志

要排查哪些搜索或查询耗时较长，可以为集群设置执行耗时阈值。Zilliz Cloud 会将耗时达到或超过阈值的 Search、HybridSearch 和 Query 请求记录转发到指定的 OSS 目录，供您分析。

## 开始之前\{#before-you-start}

- <strong>集群和套餐。</strong>准备一个运行中的 Dedicated 集群，所在项目使用企业版或更高套餐。

- <strong>账号权限。</strong>使用有权管理目标集群并使用 OSS 存储集成的账号，例如该项目的 **Project Admin**。如果您是 **Organization Owner**，也需要具备目标项目的相应权限。

| 投递目标 | 如何准备 |
| --- | --- |
| 将慢日志保存到 OSS 存储桶 | 在集群所属项目中，为集群所在地域配置 [OSS 存储集成](./integrate-with-alibaba-cloud-oss)，并确定要存放日志的目录。 |
| 将慢日志直接发送到 HTTPS 服务 | 本文所述的阿里云杭州集群仅提供 OSS 投递选项。在该集群的**慢日志设置**中无法选择项目的 HTTPS Endpoint 集成。 |

准备好存储集成后，还需在目标集群启用转发。慢日志可以独立配置，即使集群已启用审计日志或访问日志，也可以按以下步骤操作。

## 启用慢日志转发\{#enable-slow-log-forwarding}

<Supademo id="cmwydlpg1016bqm7roeky45db" title=""  />

<Procedures>

1. 登录[Zilliz Cloud 控制台](https://cloud.zilliz.com.cn/login)，打开项目，选择目标集群。

1. 打开**日志**页签，在**慢日志**卡片上点击**配置**。

1. 在**慢日志设置**中，展开**存储集成**，选择已准备好的 OSS 集成。在**目录**中填写存储桶内用于保存慢日志的目录，例如 `slow-logs/`。

1. 在**阈值**中填写要排查的最短执行耗时，单位为毫秒。按默认值 **150 ms**，耗时 150 ms 或 200 ms 的请求都会被记录，149 ms 的请求则不会。调低阈值可覆盖更多请求，调高阈值可聚焦耗时更长的请求。

1. 确认存储集成、目录和阈值后，点击**保存**。返回**慢日志**卡片查看配置状态。

</Procedures>

## 确认日志已送达\{#verify-that-logs-arrive}

<Procedures>

1. 启用转发后，选取一次执行耗时达到阈值的 Search、HybridSearch 或 Query 请求。记下请求时间、操作类型和目标 Collection。

1. 打开 OSS 集成对应的存储桶，进入配置的目录，查看新写入的日志文件。

1. 按请求时间和 Collection 找到对应记录，核对操作类型和执行耗时。找到匹配的记录，即可确认这条慢日志已送达。字段含义见[慢查询日志参考](./slow-log-reference)。

</Procedures>

## 常见问题\{#faq}

- **为什么无法点击“配置”？**

    检查集群是否正在运行，以及集群类型、项目套餐和账号权限是否满足“开始之前”列出的条件。

- **为什么找不到我的 OSS 集成？**

    在集群所属项目的**集成中心**确认 OSS 集成已创建，并核对存储桶与集群的地域。您也可以在**存储集成**下拉列表中点击**新增配置**。

- **为什么 OSS 目录里还没有慢日志？**

    先查看**慢日志**卡片上的状态和错误提示，再依次检查以下两项。

- **请求是否符合条件？**

    检查转发启用后是否有 Search、HybridSearch 或 Query 请求的执行耗时达到阈值。如果所有请求都低于阈值，目录里就不会有对应记录。

- **日志能否写入目标目录？**

    核对正在查看的存储桶和目录，并确认存储集成具有写入权限。集成测试成功后，仍需用一条符合条件的请求验证实际投递。

- **慢日志功能收费吗？**

    Zilliz Cloud 免费提供慢日志功能。
