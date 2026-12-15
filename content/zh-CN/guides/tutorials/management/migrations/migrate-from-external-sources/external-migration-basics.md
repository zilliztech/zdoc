---
title: "外部迁移概述 | Cloud"
slug: /external-migration-basics
sidebar_label: "外部迁移概述"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "外部迁移功能简化了将向量数据库和搜索系统迁移至 Zilliz Cloud 的过程。无论您是从 Qdrant 等向量数据库迁移，还是从 Elasticsearch、OpenSearch 等支持向量的搜索引擎迁移，Zilliz Cloud 均提供迁移工具，在确保数据完整性的同时最大限度降低迁移复杂度。 | Cloud"
type: origin
token: zh-external-migration-basics
sidebar_position: 59
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/external-migration-basics/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 外部迁移概述

外部迁移功能简化了将向量数据库和搜索系统迁移至 Zilliz Cloud 的过程。无论您是从 Qdrant 等向量数据库迁移，还是从 Elasticsearch、OpenSearch 等支持向量的搜索引擎迁移，Zilliz Cloud 均提供迁移工具，在确保数据完整性的同时最大限度降低迁移复杂度。

## 支持的数据源\{#supported-data-sources}

Zilliz Cloud 支持从主流向量数据库和搜索平台迁移：

| Data Source | Type | Key Features |
| --- | --- | --- |
| [Qdrant](./migrate-from-qdrant) | 向量数据库 | 开源引擎，支持云部署与自托管 |
| [Elasticsearch](./migrate-from-elasticsearch) | 搜索引擎 | 支持稠密向量与全文检索 |
| [PostgreSQL](./migrate-from-pgvector) | 关系型数据库 | 支持向量扩展（pgvector） |
| [腾讯云向量数据库](./migrate-from-tencent-cloud) | 托管服务 | 全托管向量数据库服务 |
| [OpenSearch](./migrate-from-opensearch) | 搜索平台 | 支持向量检索的 KNN 插件 |

## 核心能力\{#core-capabilities}

迁移工具提供丰富的配置选项，确保数据结构完美适配 Zilliz Cloud：

<table>
   <tr>
     <th><p>功能类别</p></th>
     <th><p>能力项</p></th>
     <th><p>描述</p></th>
   </tr>
   <tr>
     <td rowspan="4"><p><strong>Schema 管理</strong></p></td>
     <td><p>字段重命名</p></td>
     <td><p>迁移过程中重命名字段，匹配命名规范</p></td>
   </tr>
   <tr>
     <td><p>动态转固定字段</p></td>
     <td><p>将灵活元数据转为固定结构字段以提升性能。</p><p>如果元数据包含文本数据，将其转换为固定字段后会创建 <strong>VARCHAR</strong> 字段。这使该文本可启用 Full Text Search。详情参见 <a href="./full-text-search">Full Text Search</a>。</p></td>
   </tr>
   <tr>
     <td><p>添加额外字段</p></td>
     <td><p>扩展源数据外的字段，适应业务演进需求</p></td>
   </tr>
   <tr>
     <td><p>数据类型映射</p></td>
     <td><p>自动检测并映射字段类型，支持手动调整</p></td>
   </tr>
   <tr>
     <td rowspan="3"><p><strong>Collection 配置</strong></p></td>
     <td><p>智能命名处理</p></td>
     <td><p>默认保留源表名；重名时系统报错；含连字符(-)的名称自动转为下划线(_)或提示修正</p></td>
   </tr>
   <tr>
     <td><p>Shard 配置</p></td>
     <td><p>根据查询模式设置数据分布策略</p></td>
   </tr>
   <tr>
     <td><p>Partition 策略</p></td>
     <td><p>采用自动分区或自定义分组管理数据</p></td>
   </tr>
   <tr>
     <td><p><strong>Data integrity</strong></p></td>
     <td><p>主键处理</p></td>
     <td><p>创建/保留/修改记录的唯一标识符</p></td>
   </tr>
   <tr>
     <td></td>
     <td><p>字段属性设置</p></td>
     <td><p>定义字段空值规则与默认值</p></td>
   </tr>
   <tr>
     <td></td>
     <td><p>验证检查</p></td>
     <td><p>查看迁移详情</p></td>
   </tr>
   <tr>
     <td><p><strong>Full Text Search</strong></p></td>
     <td><p>迁移过程中为文本字段开启 Full Text Search。</p></td>
     <td><p>在 <strong>高级设置 → Function</strong> 中配置，可在迁移期间为 <strong>VARCHAR</strong> 字段启用 <strong>Full Text Search</strong>。如果源数据的元数据包含文本，可使用<strong>转换为固定字段</strong>将文本型元数据转换为 <strong>VARCHAR</strong> 字段。详情参见 <a href="./full-text-search">Full Text Search</a>。</p></td>
   </tr>
</table>

**索引创建控制**：可在迁移后自动创建索引，也可跳过索引创建，稍后手动创建。在最终确认步骤的**索引设置**中配置该迁移任务的索引创建方式。

## 迁移流程\{#migration-process}

采用三阶段迁移框架保障数据完整性与过程可视化：

![MPbQwTCqBhybmZbzfAfc0Xnenab](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/MPbQwTCqBhybmZbzfAfc0Xnenab.png)

### 阶段 1：连接与配置\{#phase-1-connect-and-configure}

1. 建立连接：提供源系统认证凭证（API密钥/连接字符串）

1. 选择数据：指定需迁移的索引/ Collection /表

1. 配置目标：选定 Zilliz Cloud 集群与目标 Database

### 阶段 2：检查与配置\{#phase-2-review-mappings}

检查 Schema 映射和 Shard 设置，并在提交迁移任务前选择是否创建索引。

#### Schema 映射\{#schema-mapping}

- 自动检测：识别向量字段、标量字段及元数据

- 字段定制：按需调整字段名与类型

- 类型转换：审核源目标数据类型映射

- 高级设置：配置 Partition/Partition Key/Nullable 字段

#### Shard 设置\{#shard-setting}

根据数据量优化性能配置：

- 小数据集（≤1亿行）：单分片通常足够

- 大数据集（＞10亿行）：联系[支持团队](https://zilliz.com.cn/contact-sales)获取优化方案

#### 索引设置\{#index-settings}

在最终确认步骤中，使用**索引设置**选择本次迁移任务如何为目标 Collection 创建索引。

- **迁移后创建索引**默认开启。保持开启时，迁移任务会按照现有迁移规则自动创建索引。

- 关闭该开关可跳过索引创建，稍后再手动创建，例如安排在维护窗口内创建。

<Admonition type="info" title="Note">

关闭迁移后创建索引后，迁移任务不会创建向量索引或标量索引。迁移后的 Collection 保持未加载状态。您需要手动创建索引并加载 Collection，才能执行搜索或查询。

</Admonition>

提交迁移任务前，请核对确认信息中的索引设置。

### 阶段 3：迁移与验证\{#phase-3-migrate-and-verify}

完成配置后执行迁移并监控：

- 实时监控：通过“任务中心”页面跟踪迁移状态

- 进度指标：查看已迁移行数/错误数/预计完成时间

- 错误处理：发生问题时查阅详细日志

- 验证机制：自动行数校验确保数据完整

## 迁移后\{#post-migration}

迁移成功后，请先完成以下步骤，再执行搜索或查询。如果跳过了索引创建，任务详情中会显示**已跳过索引创建**。

1. <strong>检查索引。</strong>如果保留了**迁移后创建索引**的开启状态，请确认索引已自动创建成功。如果关闭了该开关，请手动为所有向量字段创建索引，并根据业务需要为标量字段创建索引。索引配置详情参见 [AUTOINDEX](./autoindex-explained)。

1. <strong>加载 Collection。</strong>索引创建完成后，手动加载 Collection 并等待加载完成。无论索引是自动创建还是手动创建，都需要完成此步骤。详情参见 [Load 和 Release](./load-release-collections)。

1. <strong>验证迁移数据。</strong>对比源端与目标端的 Collection 数量及 Entity 数量，并执行抽样搜索或查询。验证通过后，再将应用流量切换到目标端。

## 限制说明\{#limitations}

迁移前需注意以下通用限制：

| 限制项 | 影响 | 解决方案 |
| --- | --- | --- |
| 空数据源 | 无法选择空索引/表 | 确保源数据包含有效数据后再迁移 |
| 向量字段要求 | Collection 必须包含向量数据 | 迁移前验证源数据是否含向量字段 |
| 不支持的数据类型 | 特殊类型可能无法迁移 | 查阅各数据源专属指南了解数据类型映射 |

## 开始迁移\{#getting-started}

准备将数据迁移至 Zilliz Cloud 了吗？

### 访问数据迁移\{#access-migration-portal}

<Supademo id="cmbki8mah8nohsn1rfo0g3gnl" title="Zilliz Cloud - 访问数据迁移" />

<Procedures>

1. 登录 [Zilliz Cloud 控制台](https://cloud.zilliz.com.cn/login)

1. 点击**数据迁移**，然后选择数据源平台

1. 按引导流程完成迁移

</Procedures>

### 设置 Full Text Search\{#configure-full-text-search}

如果源数据包含文本，你可以在迁移期间配置 Full Text Search，以提升文本检索效果。详情参见 [Full Text Search](./full-text-search)。

<Supademo id="cmhmtjeff0dexdqxa2qqkdsds" title="Zilliz Cloud - 设置 Full Text Search" />

<Procedures>

1. 完成源连接配置及迁移源和目标的选择后，进入 **检查字段映射** 页面。

1. 找到需要转换为 `VARCHAR` 类型的目标文本字段，点击 **转换为固定列**。

1. 展开 **高级设置**，点击 **Full Text Search**。

1. 选择输入字段，并根据需要配置和检查文本分析设置。

1. 点击 **保存**。

1. 返回迁移页面，确认配置后点击 **迁移**。

</Procedures>

## 平台专属迁移指南\{#platform-specific-migration-guides}

各平台详细操作流程、前置条件及数据映射说明：

- [从 Qdrant 迁移至 Zilliz Cloud](./migrate-from-qdrant)

- [从 Elasticsearch 迁移至 Zilliz Cloud](./migrate-from-elasticsearch)

- [从 PostgreSQL 迁移至 Zilliz Cloud](./migrate-from-pgvector)

- [从腾讯云向量数据库迁移至 Zilliz Cloud](./migrate-from-tencent-cloud)

- [从 OpenSearch 迁移至 Zilliz Cloud](./migrate-from-opensearch)
