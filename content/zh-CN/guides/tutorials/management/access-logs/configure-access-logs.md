---
title: "配置访问日志 | Cloud"
slug: /configure-access-logs
sidebar_label: "配置访问日志"
beta: PUBLIC
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "通过访问日志，您可以了解应用如何搜索和查询数据。本文介绍如何为阿里云集群选择要记录的操作和字段，将访问日志转发到阿里云对象存储（OSS），并确认日志已送达。 | Cloud"
type: origin
token: zh-configure-access-logs
sidebar_position: 100
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/configure-access-logs/source.md"
displayed_sidebar: default

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 配置访问日志

通过访问日志，您可以了解应用如何搜索和查询数据。本文介绍如何为阿里云集群选择要记录的操作和字段，将访问日志转发到阿里云对象存储（OSS），并确认日志已送达。

## 开始之前\{#before-you-start}

- <strong>集群和套餐。</strong>使用企业版或更高套餐项目中处于运行状态的 Dedicated 集群。您可以在**项目设置**中查看套餐，在集群列表中查看集群类型和运行状态。

- <strong>账号权限。</strong>使用有权管理目标集群并使用 OSS 存储集成的项目账号，例如该项目的 **Project Admin**。如果您是 **Organization Owner**，也需要获得目标项目的相应权限。

- <strong>日志设置。</strong>确认集群尚未启用审计日志。同一集群无法同时启用访问日志和审计日志。慢日志可单独配置。

根据您的投递目标，确认需要准备的集成：

| 投递目标 | 如何准备 |
| --- | --- |
| 将访问日志保存到 OSS 存储桶 | 在集群所属项目中，为集群所在地域准备 [OSS 存储集成](./integrate-with-alibaba-cloud-oss)。配置访问日志时选择该集成。 |
| 将访问日志直接发送到 HTTPS 服务 | 本文所述的阿里云杭州集群仅提供 OSS 投递选项。即使项目已创建 HTTPS Endpoint 集成，在该集群的**访问日志设置**中也无法选择它。 |

## 启用访问日志转发\{#enable-access-log-forwarding}

<Supademo id="cmwx8dwjb093wqmpklvxuzvz5" title=""  />

<Procedures>

1. 登录[Zilliz Cloud 控制台](https://cloud.zilliz.com.cn/login)，打开集群所属项目，选择目标集群。

1. 打开**日志**页签，在**访问日志**卡片上点击**配置**。

1. 在**访问日志设置**中，展开**存储集成**下拉列表，选择已准备好的 OSS 集成。在**目录**中填写存储桶内用于存放访问日志的目录，例如 `access-logs/`。

1. 拖动**采样率**滑块，设置要记录的请求百分比。调低采样率可减少日志量，设为 100% 可对所选操作的全部请求进行采样。

1. 在**操作类型**中选择要记录的操作：Search、HybridSearch 或 Query，可多选。

1. 在**输出字段**中选择分析所需的信息。例如，选择 `execution_time` 查看请求耗时，选择 `result_pks` 识别经常返回的 Entity，或选择 `result_scores` 分析搜索结果得分。每条日志固定包含 `cluster_id`、`log_type` 和 `user`。各字段的含义和适用操作见[访问日志参考](./access-log-reference)。

1. 确认配置后，点击**保存**。返回**访问日志**卡片查看配置状态，再按下节步骤检查 OSS 中是否收到日志。

</Procedures>

## 确认日志已送达\{#verify-that-logs-arrive}

<Procedures>

1. 启用转发后，对该集群中的一个 Collection 执行已勾选的操作，并记下操作类型和时间。采样率较低时，单次请求可能不会被记录。

1. 在 OSS 中打开存储集成对应的存储桶，进入配置的目录，查看新写入的日志文件。按操作类型和时间核对记录，找到对应的请求即可确认此次访问日志已送达。

</Procedures>

## 常见问题\{#faq}

- **为什么无法点击「配置」？**

    确认集群处于运行状态，且项目套餐、集群类型和账号角色满足前提条件。如果集群已启用审计日志，便无法同时启用访问日志。

- **为什么找不到已准备好的 OSS 集成？**

    打开集群所属项目的**集成中心**，核对 OSS 存储集成的项目和地域。如果尚未创建，可从**存储集成**下拉列表点击**新建配置**。

- **为什么 OSS 中还没有访问日志？**

    先查看**访问日志**卡片的状态及错误提示，再检查以下两项：

    - 请求是否发生在启用转发之后，且属于已勾选的**操作类型**。采样率较低时，可以执行多次请求后再检查。

    - 存储集成是否具有写入目标存储桶的权限，以及您查看的目录是否与配置的一致。
