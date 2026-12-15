---
title: "使用限制"
---

# 使用限制

<include target="saas">
本文介绍了 Zilliz Cloud 平台和集群的使用限制信息。如需了解更多限制信息，可向我们<a href="https://support.zilliz.com.cn/hc/zh-cn">提交请求</a>。
</include>
<include target="paas">
本文介绍了 Zilliz Cloud 平台和集群的使用限制信息。如需了解更多限制信息，您可以使用 Zilliz Cloud 提供的 OPS 系统对大多数设置进行调整。如需更多帮助，可<a href="https://support.zilliz.com.cn/hc/zh-cn">联系我们</a>。
</include>

## 组织、项目和成员\{#organizations-projects-and-members}

下表展示了单个用户可加入的最大组织和项目数。

| **内容** | **最大数量** | **描述** |
| --- | --- | --- |
<include target="saas">
| 组织 | 1 | Zilliz Cloud 账号注册成功后，系统会自动创建 1 个组织。如需更多组织，请[提交工单](https://support.zilliz.com.cn/hc/zh-cn)。1 名用户可以加入多个组织。 |
</include>
| 项目 | 100 | 每个用户在每个组织中最多可以创建 100 个项目。 |

## 用户与角色\{#users-and-roles}

下表展示了 Zilliz Cloud 中用用户与角色的数量限制。

| **内容** | **最大数量** | **描述** |
| --- | --- | --- |
<include target="saas">
| 组织用户 | 100 | 每个组织中最多可容纳 100 名组织用户。 |
</include>
| 集群用户 | 500 | 每个集群中最多可容纳 500 名集群用户。 |
| 集群自定义角色 | 500 | 每个集群中最多可创建 500 个自定义角色。如需取消此限制，请[联系我们](http://support.zilliz.com.cn)。 |

## 服务账号\{#service-accounts}

| 内容 | 最大数量 | 描述 |
| --- | --- | --- |
| 服务账号 | 1000 | 每个组织最多可创建 1000 个服务账号。 |

## API 密钥\{#api-keys}

| 内容 | 最大数量 | 描述 |
| --- | --- | --- |
| API 密钥 | 2,000 | 每个服务账号最多可创建 2,000 个 API 密钥。 |

## 控制台 IP 白名单\{#console-ip-allowlist}

| **内容** | **最大数量** | **描述** |
| --- | --- | --- |
| 组织控制台 IP 白名单中 IP 地址 | 100 | 每个组织的控制台 IP 白名单中最多可添加 100 个 IP 地址或 CIDR。 |

<include target="saas">
## Volume\{#volumes}

| **内容** | **最大数量** | **描述** |
| --- | --- | --- |
| 内部 Volume | 100 | 每个组织中可创建最多 100 个内部 Volume。 |
| 外部 Volume | 100 | 每个组织中可创建最多 100 个外部 Volume。 |

</include>
## 集群\{#clusters}
<include target="saas">

### 集群数量\{#clusters-1}

集群数量的限制取决于您的支付方式和集群部署方式。

- **未绑定有效支付方式**

    | **集群部署方式** | **最大数量** | **描述** |
    | --- | --- | --- |
    | Free | 1 | 不论是否绑定有效支付方式，每个组织中最多只可创建一个 Free 集群。如需创建新的 Free 集群，请先删除现有的 Free 集群。 |
    | Serverless 或 Dedicated | 1 | 未绑定有效支付方式，最多可免费试用一个 Serverless 或 Dedicated 集群。如需更多集群，请添加支付方式。 |

- **已绑定有效支付方式**

    | **集群部署方式** | **最大数量** | **描述** |
    | --- | --- | --- |
    | Serving - Free | 1 | 不论是否绑定有效支付方式，每个组织中最多只可创建一个 Free 集群。如需创建新的 Free 集群，请先删除现有的 Free 集群。 |
    | Serving - Serverless | 100 | 每个项目中最多创建 100 个 Serving 的 Serverless 集群。 |
    | Serving - Dedicated | 100 | 每个项目中最多创建 100 个 Serving 的 Dedicated 集群。 |
    | On-demand | 20 | 每个项目中最多创建 100 个湖检索型。 |
</include>

### CU\{#cus}

计算单元（CU）是指用于提供向量检索、分析服务的一组硬件资源。CU 提供了并行数据处理的基础计算资源，不同类型的 CU 结合了各异的 CPU、内存和存储配置。CU 的概念仅针对 Dedicated 集群。

| **集群部署方式** | **限制** | **描述** |
| --- | --- | --- |
| Serving-Dedicated | CU 规格 &ast; Replica 数量 &lt;=204,800 | 在自助操作时，单个 Serving-Dedicated 集群最多使用 2,048 个 CU。如果创建了 Replica，CU 规格与 Replica 数量的乘积不得超过 204,800。 |
| On-demand | 8&lt;= CU 规格 &lt;= 256 | 自助操作时，单个湖检索型的 CU 配置范围为 8–256。 |

如需创建超过 2048 个 CU 规格的集群，请[联系我们](https://zilliz.com.cn/contact-sales?firstname=xushuang&lastname=hu&company=Zilliz&name=Zilliz&email=xushuang.hu@zilliz.com&fullname=hu%20xushuang&phone=--&country=)。
<include target="saas">

### vCU\{#vcus}

vCU 是用于衡量读取（如 search、query）和写入操作（如 insert、upsert、delete）所消耗资源的基本单位。vCU 的概念仅针对 Free 和 Serverless 集群。

| **集群部署方式** | **限制** |
| --- | --- |
| Free | 每月 250 万 vCU |
| Serverless | 无 |

### 容量\{#capacity}

| **集群部署方式** | **限制** |
| --- | --- |
| Free | 每个集群 5 GB（相当于每个集群可容纳 100 万个 768 维向量）。 |
| Serverless | Zilliz Cloud Serverless 集群无硬性容量限制。 |
| Dedicated | Zilliz Cloud Dedicated 集群无硬性容量限制。 |

<Admonition type="info" title="说明">

Dedicated 集群的容量上限会根据您选择的 CU 类型与 CU 大小的不同而发生变化。如果容量不足，可以尝试调整 CU 类型和大小。具体操作步骤，可以参考[全球集群扩缩容](./scale-global-cluster)。

</Admonition>
</include>

## Database\{#databases}

- 每个 Serving-Dedicated 集群中最多可创建 1024 个 Database。

- 每个 项目中最多可创建 100 个湖检索型的 Database。

- 默认的 Default Database 不可删除。

## Replica\{#replicas}

如需添加 Replica，集群规格需要为 **8 CU 或以上**。此外，Replica 功能还具有以下限制

| **内容** | **限制** | **描述** |
| --- | --- | --- |
| Replica 数量 | 100 | 每个集群最多可添加 100 个 Replica。 |
| Query CU x Replica 数量 | 204,800 | 每个集群的 Query CU x Replica 数量不得超过 204,800 |

<Admonition type="info" title="说明">

对于创建较早、兼容 Milvus 版本较低的部分集群，可能需要规格在 12 CU 或以上才可以添加 Replica。

如果想在小规模集群（Query CU 数量小于 8）中添加 Replica，请[联系我们](https://support.zilliz.com.cn/hc/zh-cn)。

</Admonition>

## Collection\{#collections}

<include target="paas">
### 兼容 Milvus v2.4.x 的集群\{#clusters-compatible-with-milvus-v24x}

根据您的集群使用的 CU 数量的不同，每 CU 支持创建最多 256 个 Collection 或 1,024 个 Partition。其中，每个 Collection 最多可创建 1,024 个 Partition。每个 Collection 支持创建最多 1,024 个 Partition。 您可以参考如下公式计算您的集群中的 Collection 和 Partition 的数量上限。

![QJ1jwpa8YhQegqbrAYWcJEOUnWf](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/QJ1jwpa8YhQegqbrAYWcJEOUnWf.png)

- 集群中 Collection 的数量上限应该在 256 和集群的 CU 数量之积与 16,384 间取最小值。

- 集群中所有 Collection 中的 Partition 的总数量应该在 1,024 和集群的 CU 数量之和与 65,536 间取最小值。

- 上述条件需同时满足。

### 兼容 Milvus v2.5.x 的集群\{#clusters-compatible-with-milvus-v25x}

</include>
根据您的集群使用的 CU 数量的不同，每 CU 支持创建最多 1,024 个 Collection 或 4,096 个 Partition。其中，每个 Collection 最多可创建 1,024 个 Partition。您可以参考如下公式计算您的集群中的 Collection 和 Partition 的数量上限。

![RBu3wbDwihqeFgbFZwQcIpXNnUf](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/RBu3wbDwihqeFgbFZwQcIpXNnUf.png)

- 集群中 Collection 的数量上限应该在 1,024 和集群的 CU 数量之积与 16,384 间取最小值。

- 集群中所有 Collection 中的 Partition 的总数量应该在 4,096 和集群的 CU 数量之积与 65,536 间取最小值。

- 上述条件需同时满足。
<include target="saas">

<Admonition type="info" title="说明">

对于 **Free** 和 **Serverless** 集群，执行如下限制：

- 单个 **Free** 集群支持最多 **5** 个 Collection。

- 单个 **Serverless** 集群支持最多 **100** 个 Collection。

</Admonition>
</include>

### 字段\{#fields}

<table>
   <tr>
     <th><p><strong>内容</strong></p></th>
     <th><p><strong>最大数量</strong></p></th>
   </tr>
   <tr>
     <td><p>所有字段（每个 Collection）</p></td>
     <td><ul><li><p>兼容 Milvus v3.0.x 的集群：256</p></li><li><p>兼容 Milvus v2.x 的集群：64</p></li></ul></td>
   </tr>
   <tr>
     <td><p>向量字段（每个 Collection）</p></td>
<include target="saas">
     <td><ul><li><p>Free & Serverless：4</p></li><li><p>Dedicated：10</p></li></ul></td>
</include>
<include target="paas">
     <td><p>10</p></td>
</include>
   </tr>
</table>

每个 StructArray 字段计为 1 加上其子字段的数量。动态字段（`$meta`）不计入。向现有 Collection 添加字段时同样受此限制。

关于字段的其他限制：

- 某些字段（如 VarChar 或 JSON）使用的内存超出预期，可能导致集群空间耗尽。

### 向量维度\{#dimensions}

向量字段的最大维度数为 32768。

### Shard\{#shards}

<include target="saas">
Shard 的数量上限取决于集群部署方式和 CU 规格。
</include>
<include target="paas">
Shard 的数量上限取决于 CU 规格。
</include>

<include target="saas">
<table>
   <tr>
     <th colspan="2"><p><strong>集群部署方式和 CU 规格</strong></p></th>
     <th><p><strong>数量上限</strong></p></th>
   </tr>
   <tr>
     <td colspan="2"><p>Free</p></td>
     <td><p>2</p></td>
   </tr>
   <tr>
     <td colspan="2"><p>Serverless</p></td>
     <td><p>2</p></td>
   </tr>
   <tr>
     <td rowspan="4"><p>Dedicated</p></td>
     <td><p>1 - 2 CU</p></td>
     <td><p>2</p></td>
   </tr>
   <tr>
     <td><p>4 - 8 CU</p></td>
     <td><p>4</p></td>
   </tr>
   <tr>
     <td><p>12 - 64 CU</p></td>
     <td><p>8</p></td>
   </tr>
   <tr>
     <td><p>&gt; 64 CU</p></td>
     <td><p>16</p></td>
   </tr>
</table>
</include>
<include target="paas">
| CU 规格 | 数量上限 |
| --- | --- |
| 1 - 2 CU | 2 |
| 4 - 8 CU | 4 |
| 12 - 64 CU | 8 |
| \> 64 CU | 16 |
</include>

### 速率限制\{#rate-limit}

此外，Zilliz Cloud 针对 Serverless 和 Dedicated 集群中的 Collection 和 Partition 操作（包括创建、加载、释放、删除）还具有速率限制。

|  | **Rate limits** |
| --- | --- |
| Collection 操作（创建、加载、释放、删除） | 每个集群 20 req/s。 |
| Partition 操作（创建、加载、释放、删除） | 每个集群 20 req/s。 |

## Partition\{#partitions}

下表列出了 Partition 的数据写入量限制。

| 项目 | 限制 | 说明 |
| --- | --- | --- |
| Partition 数据写入量 | 2 TB | 单个 Partition 的数据写入量限制为 2 TB。 |

## 数据操作\{#operations}

下文将介绍 Zilliz Cloud 集群中常见数据操作的速率限制。

### Insert 和 Upsert\{#insert-and-upsert}

速率限制根据集群部署方式和 CU 数量而有所不同。以下表格列出了插入操作的速率限制。

<include target="saas">
|  | **Insert 和 Upsert 最大速率限制** |
| --- | --- |
| Free 版集群 | 2 MB/s |
| Serverless 版集群 | 10 MB/s |
| Dedicated 版集群 | 16 MB/s + 1 MB/s × CU<br/>最高不超过 256 MB/s。 |
</include>
<include target="paas">
| **Insert 和 Upsert 最大速率限制** |
| --- |
| 16 MB/s + 1 MB/s × CU<br/>最高不超过 256 MB/s。 |
</include>

示例：

- `1 CU`: `17 MB/s`

- `8 CUs`: `24 MB/s`

- `64 CUs`: `80 MB/s`

- `240 CUs`: `256 MB/s`

- `>= 240 CUs`: 最高 `256 MB/s`

此外，还适用以下额外限制：

- 单个 shard 的写入速率不得超过 32 MB/s。

- 在 Insert 数据时，请确保包含所有在 Schema 中已定义的字段。如果 Collection 启用了 AutoID，则排除主键。

- 在 Upsert 数据时，请确保包含所有在 Schema 中已定义的字段。

- 为了使 Insert 或 Upsert 的数据能够立即被检索到，建议将搜索或查询请求中的一致性级别更改为 **Strong**。详细信息，请参阅[一致性水平](./consistency-level)。

### Index\{#index}

不同字段类型对应不同类型的索引。以下表格列出了可索引的字段类型及其对应的索引类型。

| **字段类型** | **索引类型** | **度量类型** |
| --- | --- | --- |
| 向量字段 | AUTOINDEX | L2, IP, 和 COSINE |
| VarChar 字段 | TRIE | N/A |
| Int8/16/32/64 | STL_SORT | N/A |
| Float32/64 | STL_SORT | N/A |

### Flush\{#flush}

每个集群的 Flush 请求速率限制为每秒 0.1 个请求，该限制具体适用于以下集群类型：

- 兼容 Milvus 2.4.x 或更高版本的 Serverless 集群；

- 升级到 Beta 版本的 Dedicated 集群，该集群类型兼容 Milvus 2.4.x 或更高版本。

<Admonition type="info" title="说明">

不建议您手动执行 Flush 操作。Zilliz Cloud 会自动优雅地处理数据 Flush 操作。

</Admonition>

### Load\{#load}

每个集群的加载请求速率限制为每秒 **20** 个请求。

<Admonition type="info" title="说明">

对于已加载的 Collection，即使有新数据插入，您无需重复执行加载操作。

</Admonition>

### Search\{#search}

每个搜索请求/响应的大小不应超过 **64** MB。

<include target="saas">
根据集群部署方式，每个搜索请求携带的查询向量（**nq**）上限有所不同：
</include>
<include target="paas">
根据集群部署方式，每个搜索请求携带的查询向量（**nq**）上限有所不同最多不超过 16,384 个。
</include>

<include target="saas">
- Free 和 Serverless 集群：**nq** 不超过 **10**

- Dedicated 集群：**nq** 不超过 **16384**

根据集群部署方式，每个搜索响应返回的 Entity 数量（**topK**）上限有所不同：

- Free 和 Serverless 集群：**topK** 不超过 **1024**

- Dedicated 集群：**topK** 不超过 **16384**
</include>
<include target="paas">
根据集群部署方式，每个搜索响应返回的 Entity 数量（**topK**）上限有所不同最多不超过 16,384 个。
</include>

### Query\{#query}

每个查询请求/响应的大小不应超过 **64** MB。

每个查询响应返回的 Entity 数量（**topK**）不超过 **16384** 个。

### Delete Entity\{#delete}

每个删除请求/响应的大小不应超过 **64** MB。

每个集群的删除请求速率限制为每秒 **0.5** MB。

### Drop Collection\{#drop}

每个集群的删除请求速率限制为每秒 **20** 个请求。

### Data Import\{#data-import}

单 Collection 支持最多 **10,000** 个正在运行或待运行的数据导入任务。

此外，Zilliz Cloud 还对导入的文件大小有以下限制。

<include target="saas">
| 文件类型 | 本地导入 | 对象存储导入 |
| --- | --- | --- |
| JSON | 1 GB | **Free**: 单次导入总文件大小最大为 1 GB，单个文件大小最大为 1 GB，单次最多导入 1,000 个文件。<br/>**Serverless & Dedicated**: 单次导入总文件大小最大为 1 TB，单个文件大小最大为 10 GB，单次最多导入 1,000 个文件。 |
| Parquet | 1 GB | **Free**: 单次导入总文件大小最大为 1 GB，单个文件大小最大为 1 GB，单次最多导入 1,000 个文件。<br/>**Serverless & Dedicated**: 单次导入总文件大小最大为 1 TB，单个文件大小最大为 10 GB，单次最多导入 1,000 个文件。 |
| Numpy | 暂不支持 | **Free**: 单次导入总文件大小最大为 1 GB，单个文件大小最大为 1 GB，单次最多导入 1,000 个文件。<br/>**Serverless & Dedicated**: 单次导入总文件大小最大为 1 TB，单个子文件夹大小最大为 10 GB，单次最多导入 1,000 个子文件夹。 |

| 文件类型 | 本地导入 | 对象存储导入 |
| --- | --- | --- |
| JSON | 1 GB | **Free**: 单次导入总文件大小最大为 1 GB，单个文件大小最大为 1 GB，单次最多导入 1,000 个文件。<br/>**Serverless & Dedicated**: 单次导入总文件大小最大为 1 TB，单个文件大小最大为 10 GB，单次最多导入 1,000 个文件。 |
| Parquet | 1 GB | **Free**: 单次导入总文件大小最大为 1 GB，单个文件大小最大为 1 GB，单次最多导入 1,000 个文件。<br/>**Serverless & Dedicated**: 单次导入总文件大小最大为 1 TB，单个文件大小最大为 10 GB，单次最多导入 1,000 个文件。 |
| Numpy | 暂不支持 | **Free**: 单次导入总文件大小最大为 1 GB，单个文件大小最大为 1 GB，单次最多导入 1,000 个文件。<br/>**Serverless & Dedicated**: 单次导入总文件大小最大为 1 TB，单个子文件夹大小最大为 10 GB，单次最多导入 1,000 个子文件夹。 |

</include>
请参阅[支持的对象存储](./data-import-storage-options)和[支持的数据格式](./data-import-format-options)了解更多。

## 数据备份（控制台）\{#backup-on-console}

手动创建的备份会永久保留。

自动创建的备份可最多保存 30 天。

## 数据恢复（控制台）\{#restore-on-console}

您可以从快照中恢复 Zilliz Cloud 集群。恢复的集群和原集群应属于同一地域，并使用相同的 CU 类型。

## IP 白名单\{#ip-access-list}

| **内容** | **最大数量** | **描述** |
| --- | --- | --- |
| 控制台 IP 白名单 | 100 | 控制台 IP 白名单中最多可添加 100 个 IP 地址。 |
<include target="saas">
| 集群 IP 白名单 | 100 | 集群 IP 白名单中最多可添加 100 个 IP 地址。 |
</include>

## 迁移\{#migrations}

<include target="saas">
您可以将数据从其他供应商迁移到您的 Zilliz Cloud 集群，每次迁移的最大集合数量会因您的 Zilliz Cloud 集群订阅计划而异。

| 目标集群订阅计划 | 每次迁移支持的最大 Collection 数量 |
| --- | --- |
| Free | 5 |
| Serverless / Dedicated | 10 |
</include>
<include target="paas">
您可以将数据从其他供应商迁移到您的 Zilliz Cloud 集群，每次迁移的最大集合数量会因您的 Zilliz Cloud 集群而异。每次迁移最多可以迁移 **10** 个 Collection。
</include>

## Private Endpoint\{#private-endpoint}

| **内容** | **最大数量** | **描述** |
| --- | --- | --- |
| Private Enpoint | 10 | 每个项目最多可创建 10 个 Private Endpoint。 |



<DocCardList />
