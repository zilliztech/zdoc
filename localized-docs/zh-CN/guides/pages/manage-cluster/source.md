---
title: "管理集群"
description: "本文介绍如了集群的生命周期，以便您能够充分利用 Zilliz Cloud 控制台来管理集群。"
---

# 管理集群

本文介绍如了集群的生命周期，以便您能够充分利用 Zilliz Cloud 控制台来管理集群。

## 重命名集群\{#rename-cluster}

<Procedures>

1. 前往目标集群的**集群详情**页。

1. 点击**操作**并选择**重命名**。

    ![PGmQbV5RFom1emxTc0Kct0sQnAb](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/pgmqbv5rfom1emxtc0kct0sqnab.png "PGmQbV5RFom1emxTc0Kct0sQnAb")

1. 输入集群的新名称并点击**保存**。

    ![XGqrbaHUKoTJ1rx6vifcdnYqnmg](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/xgqrbahukotj1rx6vifcdnyqnmg.png "XGqrbaHUKoTJ1rx6vifcdnYqnmg")

</Procedures>

## 修改集群描述\{#edit-description}

<Procedures>

1. 前往目标集群的**集群详情**页。

1. 鼠标移动到集群描述上，点击**编辑**按钮。

    ![NZTpbPC9NoEdDlxE0ndcmaSmn1b](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/nztpbpc9noeddlxe0ndcmasmn1b.png "NZTpbPC9NoEdDlxE0ndcmaSmn1b")

1. 输入集群的新描述并点击**保存**。

    ![Ot7Vb8HN7oufPoxnMQPc6vItnXg](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/ot7vb8hn7oufpoxnmqpc6vitnxg.png "Ot7Vb8HN7oufPoxnMQPc6vItnXg")

</Procedures>

## 挂起集群\{#suspend-cluster}

<include target="saas">
对于运行中的 Dedicated 集群，系统会根据其 CU 和存储用量计费。为了节省成本，您可以选择挂起集群。集群挂起后，仅收取存储费用。

<Admonition type="info" title="说明">

包年包月的 Dedicated 集群不支持挂起。

</Admonition>

请注意，在集群处于“挂起中”的状态时，您无法对集群进行其他操作。

</include>
您可以通过 Web 控制台或使用 RESTful API 和 SDK 挂起 Dedicated 集群。

<Tabs groupId="cluster" defaultValue="console" values={[{"label":"Cloud 控制台","value":"console"},{"label":"cURL","value":"bash"}]}>

<TabItem value="console">

前往目标集群的**集群详情**页，并跟随以下指南挂起 Dedicated 集群。

<Supademo id="cm9uraerl02a5wbbiavqhws6u" title=""  />

<Procedures>

1. 进入目标集群的详情页面，点击 **操作**。

1. 在下拉菜单中选择 **挂起**。

1. 在弹出的确认对话框中，点击 **挂起**。集群状态将变为 **挂起中**。

1. 等待集群状态变为 **已挂起**，即表示操作成功。

</Procedures>

</TabItem>

<TabItem value="bash">

以下为示例代码，请将示例中的 `{API_KEY}` 替换为您自己的Zilliz Cloud API 密钥。

以下 `POST` 通过请求体挂起了 Dedicated 集群。

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com.cn/v2/clusters/${CLUSTER_ID}/suspend" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \

# {
#     "code": 0,
#     "data": {
#         "clusterId": "inxx-xxxxxxxxxxxxxxx",
#         "prompt": "Successfully Submitted. The cluster will not incur any computing costs when suspended. You will only be billed for the storage costs during this time."
#     }
# }
```

以下为参数说明：

<include target="saas">
- `{API_KEY}`：用于验证 API 请求的鉴权信息。请使用您自己的 Zilliz Cloud API 密钥。
</include>
<include target="paas">
- `{API_KEY}`：用于验证 API 请求的鉴权信息。请使用您自己的 Zilliz Cloud API 密钥。值得注意的是，API 密钥仅能用于调用平台 API（控制面）请求。对于数据面连接，请使用集群鉴权凭据（`username:password`）。
</include>

- `{CLUSTER_ID}`: 需要挂起的 Dedicated 集群的 ID。

更多详细信息，请参考[挂起集群](/reference/restful/suspend-cluster-v2)。

</TabItem>

</Tabs>

集群挂起请求成功后，会生成一条任务记录。您可以前往[任务中心](./job-center)查看任务进度。

## 恢复运行集群\{#resume-cluster}
<include target="saas">

Free 集群在连续 7 天不活跃后会自动挂起，您可以随时恢复运行集群。不活跃是指该集群没有任何 Web 控制台操作或 API 操作，包括搜索、查询、插入、删除，以及通过 SDK、RESTful API 或 gRPC 发起的请求。任何与集群的交互都会重置 7 天计时器，并使集群保持活跃状态。

Serverless 集群不支持挂起和恢复运行的操作。

Dedicated 集群在手动挂起后也按需手动恢复运行。

<Admonition type="info" title="说明">

包年包月的 Dedicated 集群不支持挂起或恢复运行。

</Admonition>
</include>

请注意，在集群处于“恢复运行中”的状态下，您无法对集群进行其他操作。

您可以通过 Web 控制台或使用 RESTful API 和 SDK 恢复运行集群。

<Tabs groupId="cluster" defaultValue="console" values={[{"label":"Cloud 控制台","value":"console"},{"label":"cURL","value":"bash"}]}>

<TabItem value="console">

前往目标集群的**集群详情**页，并跟随以下指南恢复运行集群。

<Supademo id="cm9urqadl02ifwbbijvvktj23" title=""  />

<Procedures>

1. 进入目标集群的详情页面，点击 **操作**。

1. 在下拉菜单中选择 **恢复运行**。

1. 在弹出的确认对话框中，点击 **恢复运行**。集群状态将变为 **恢复运行中**。

1. 等待集群状态变为 **运行中**，即表示操作成功。

</Procedures>

<include target="paas">
<Admonition type="info" title="说明">

在单击**恢复运行**后，您将看到自动弹出的**检查项目资源配额**窗口。如果当前项目的资源充足，该窗口在检查完成后会自动消失。如果资源不足，您可以：

- 单击**前往项目资源设置**按钮，以便编辑当前项目的资源设置，或者

- 单击**返回上一步**按钮，以便编辑当前集群的相关设置。

操作期间会消耗少量额外资源，并在操作完成后释放。

</Admonition>

</include>
</TabItem>

<TabItem value="bash">

以下为示例代码，请将示例中的 `{API_KEY}` 替换为您自己的Zilliz Cloud API 密钥。

以下 `POST` 通过请求体将集群回复运行。

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com.cn/v2/clusters/${CLUSTER_ID}/resume" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \

# {
#     "code": 0,
#     "data": {
#         "clusterId": "inxx-xxxxxxxxxxxxxxx",
#         "prompt": "successfully Submitted. Cluster is being resumed, which is expected to takes several minutes. You can access data about the creation progress and status of your cluster by DescribeCluster API. Once the cluster status is RUNNING, you may access your vector database using the SDK."
#     }
# }
```

以下为参数说明：

<include target="saas">
- `{API_KEY}`：用于验证 API 请求的鉴权信息。请使用您自己的 Zilliz Cloud API 密钥。
</include>
<include target="paas">
- `{API_KEY}`：用于验证 API 请求的鉴权信息。请使用您自己的 Zilliz Cloud API 密钥。值得注意的是，API 密钥仅能用于调用平台 API（控制面）请求。对于数据面连接，请使用集群鉴权凭据（`username:password`）。
</include>

- `{CLUSTER_ID}`: 需要恢复运行的集群的 ID。

更多详细信息，请参考[恢复集群](/reference/restful/resume-cluster-v2)。

</TabItem>

</Tabs>

集群恢复运行请求成功后，会生成一条任务记录。您可以前往[任务中心](./job-center)查看任务进度。
<include target="saas">

## 升级集群部署方式\{#upgrade-deployment-option}

部分高级功能仅限 Dedicated 集群使用，建议您升级集群部署方式。

| **部署方式升级** | **说明** |
| --- | --- |
| Free 升级至 Serverless | 您的 Free 集群将升级为 Serverless 的部署方式。集群部署方式升级后，无法降级。 |
| Free 升级至 Dedicated | 系统将创建一个新的 Dedicated 集群，并自动迁移您现有 Free 集群中的数据。原有的 Free 集群将被保留。<br/>请务必在应用程序代码中更新集群的 Endpoint 信息。 |
| Serverless 升级至 Dedicated | 系统将创建一个新的 Dedicated 集群，并自动迁移您现有 Serverless 集群中的数据。原有的 Serverless 集群将被保留。<br/>请务必在应用程序代码中更新集群的 Endpoint 信息。 |

<Admonition type="info" title="说明">

将兼容 Milvus 3.0 的 Free 或 Serverless 集群升级至 Dedicated 时，新建的 Dedicated 集群会自动使用 Milvus 3.0，您无需手动选择版本。

</Admonition>

以下 Demo 以 Free 至 Dedicated 升级为例展示了如何升级集群部署方式。

<Supademo id="cmfnfy1340ixx1d3n1nf50j8f" title=""  />

<Procedures>

1. 进入目标集群的详情页面，点击 **升级**。

1. 在 **升级部署方式** 对话框中，选择目标部署方式：

    - **vServerless**：点击 **立刻升级**。

    - **Dedicated**：点击 **升级到新集群**，配置新集群后点击 **创建**。

</Procedures>

## 升级集群兼容版本以试用公测版功能\{#upgrade-cluster-for-preview-features}

如需在已有 Dedicated 集群上试用公测版新功能，请参考以下 Demo 升级集群的兼容 Milvus 版本。

如果您准备创建新的 Dedicated 集群，可以在创建时直接选择公测版 Milvus，无需在创建后额外升级。具体操作，请参见[创建按量计费集群](./create-pay-as-you-go-cluster)。

<Admonition type="info" title="说明">

- 公测版功能适用于功能评估及非关键业务的生产环境，相关功能在正式发布前可能调整。

- 升级后不支持降级至较早的 Milvus 版本。

- 升级前，请检查 SDK 版本并按需更新。详情请参见[安装 SDK](./install-sdks)。

- 已启用客户管理的加密密钥（CMEK）的集群暂不支持升级到 Milvus 3.0.x。自动升级时，Zilliz Cloud 会跳过这些集群。手动升级时，系统会报错。

</Admonition>

![upgrade-to-preview-version-cn](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/upgrade-to-preview-version-cn.png "upgrade-to-preview-version-cn")

<Procedures>

1. 进入目标集群的 **集群详情** 页面，点击 **试用公测版新功能**。

1. 在弹出的对话框中，阅读相关说明，输入集群名称，并勾选同意服务条款。

1. 点击 **升级**。

</Procedures>

## 转换为全球集群\{#convert-to-a-global-cluster}

如果您需要将现有的 Dedicated 集群转换为[全球集群](./global-cluster-explained)，请参考以下 Demo。

<Admonition type="info" title="说明">

- 全球集群兼容 Milvus 3.0.x 版本。

<NextChannel action="include">

- 全球集群不支持 Snapshot。将 Dedicated 集群转换为全球集群后，转换前创建的所有 Snapshot 将不可用。

</NextChannel>

</Admonition>

<Supademo id="cmm5p53sh3hogdtfhemesjhv0" title=""  />

<Procedures>

1. 进入目标 Dedicated 集群的详情页面。

1. 点击 **操作**，选择 **转换为全球集群**。

1. 输入新全球集群的名称。当前 Dedicated 集群将作为主集群。

1. 配置并添加一个或多个从集群，然后提交转换请求。

1. 等待转换任务完成，即表示操作成功。

</Procedures>
</include>

## 删除集群\{#drop-cluster}

您可以删除不再需要的集群。您可以通过 Web 控制台或使用 RESTful API 和 SDK 删除集群。

<Tabs groupId="cluster" defaultValue="console" values={[{"label":"Cloud 控制台","value":"console"},{"label":"cURL","value":"bash"}]}>

<TabItem value="console">

前往目标集群的**集群详情**页，并跟随以下指南删除集群。

<Supademo id="cm9us4mn102n1wbbinzd427jg" title=""  />

<Procedures>

1. 进入目标集群的详情页面，点击 **操作**。

1. 在下拉菜单中选择 **删除**。

1. 在弹出的确认对话框中，点击 **删除**。

1. 页面右上角出现成功提示，即表示集群已删除。

</Procedures>

</TabItem>

<TabItem value="bash">

以下为示例代码，请将示例中的 `{API_KEY}` 替换为您自己的Zilliz Cloud API 密钥。

以下 `DELETE` 通过请求体删除了集群。

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com.cn/v2/clusters/${CLUSTER_ID}/drop" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \

# {
#     "code": 0,
#     "data": {
#         "clusterId": "inxx-xxxxxxxxxxxxxxx",
#         "prompt": "The cluster has been deleted. If you consider this action to be an error, you have the option to restore the deleted cluster from the recycle bin within a 30-day period. Kindly note, this recovery feature does not apply to free clusters."
#     }
# }
```

以下为参数说明：

<include target="saas">
- `{API_KEY}`：用于验证 API 请求的鉴权信息。请使用您自己的 Zilliz Cloud API 密钥。
</include>
<include target="paas">
- `{API_KEY}`：用于验证 API 请求的鉴权信息。请使用您自己的 Zilliz Cloud API 密钥。值得注意的是，API 密钥仅能用于调用平台 API（控制面）请求。对于数据面连接，请使用集群鉴权凭据（`username:password`）。
</include>

- `{CLUSTER_ID}`: 需要恢复运行的集群的 ID。

更多详细信息，请参考[删除集群](/reference/restful/drop-cluster-v2)。

</TabItem>

</Tabs>
