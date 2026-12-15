---
title: "阿里云对象存储"
---

# 阿里云对象存储

<include target="saas">
Zilliz Cloud 支持与阿里云对象存储 OSS 集成。

该存储集成可用于：

- [External volumes](./external-volume)

- [导出备份文件](./export-backup-files)

- [转发审计日志](./audit-logs)

- [转发访问日志](./access-log-overview)

<Admonition type="info" title="说明">

此功能仅限**企业版**项目使用。

</Admonition>

![GPQdwo63IhxSjqbk9vkcdZQXngM](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/GPQdwo63IhxSjqbk9vkcdZQXngM.png)

## 开始前\{#before-you-start}

- 要将 Zilliz Cloud 与阿里云对象存储 OSS 集成，您需要拥有**组织管理员**或**项目管理员**权限。如果您权限不足，请联系 Zilliz Cloud 管理员。

- 您需要具备阿里云 **RAM 管理员**权限。有关更多信息，请参考 [RAM 基本概念](https://help.aliyun.com/zh/ram/product-overview/terms)。

## 步骤 1：集成基础设置\{#step-1-start-integration-on-zilliz-cloud}

![integrate-with-oss-1](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/integrate-with-oss-1.png "integrate-with-oss-1")

<Procedures>

1. 登录 [Zilliz Cloud 控制台](https://cloud.zilliz.com.cn/login)。

1. 进入目标项目，点击左侧导航栏的**集成中心**。

1. 在<strong>阿里云对象存储服务（OSS）</strong>区域，点击 **+ 添加配置**。

1. 在弹出的对话框中，完成基础设置：

    - **配置名称**：为此集成设置一个唯一名称（如：`bucket_for_backup`）。

    - **配置描述**（可选）：为此集成添加描述（如：`for export backup file`）。

    - **Bucket 权限**：选择 Zilliz Cloud 对您的对象存储桶具有的访问级别。下表说明了这些选项。

        | **权限** | **说明** |
        | --- | --- |
        | 只读 | Zilliz Cloud 只能从存储桶中读取文件。用于为 External Collections 提供支持的 [External volumes](./external-volume)。 |
        | 读写 | Zilliz Cloud 既可以从 bucket 中读取数据，也可以向 bucket 中写入数据。用于[导出备份文件](./export-backup-files)、[转发审计日志](./audit-logs)或[转发访问日志](./access-log-overview)。 |

1. 继续执行[步骤 2](./integrate-with-alibaba-cloud-oss)。

</Procedures>

## 步骤 2：设置 OSS 存储空间\{#step-2-create-s3-bucket}

![integrate-with-oss-2](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/integrate-with-oss-2.png "integrate-with-oss-2")

<Procedures>

1. 登录 [OSS 管理控制台](https://oss.console.aliyun.com/)。

1. 在左侧导航栏，单击 <strong>Bucket 列表，</strong>然后单击**创建 Bucket**。

1. 在**创建 Bucket** 面板，按如下说明配置各项参数。

    1. **Bucket 名称**：为您的 OSS 存储空间设置一个唯一名称。

    1. **地域**：指定存储空间所在的云地域。注意，存储空间所在地域必须和目标 Zilliz Cloud 集群或 Volume所在的地域相同。有关 Zilliz Cloud 支持的云地域，请参考[云服务提供商和地域](./cloud-providers-and-regions)。

    1. 其他设置可以保持默认。配置完成后，点击**完成创建**。

    有关更多创建信息，请参考[如何创建存储空间](https://help.aliyun.com/zh/oss/user-guide/create-a-bucket-4)。

1. 返回 [Zilliz Cloud 控制台](https://cloud.zilliz.com.cn/login)。在<strong>创建 OSS 存储空间（Bucket）</strong>步骤中，选择刚才创建的 **Bucket 名称** 和 **Bucket 地域**。然后继续执行[步骤 3](./integrate-with-alibaba-cloud-oss)。

</Procedures>

## 步骤 3：创建权限策略\{#step-3-create-iam-policy}

要使 Zilliz Cloud 访问 OSS 存储空间，您需要创建一个权限策略。该策略应包含必要的操作权限和资源，确保 Zilliz Cloud 能顺利地与您的存储空间进行备份文件的传输。

![integrate-with-oss-3](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/integrate-with-oss-3.png "integrate-with-oss-3")

为方便起见，可以使用脚本编辑器来创建权限策略。

<Procedures>

1. 在 [RAM 控制台](https://ram.console.aliyun.com/)，选择**权限管理 > 权限策略**。

1. 在**权限策略**页面，单击**创建权限策略**。

1. 在**创建权限策略**页面，单击**脚本编辑**页签。

1. 将 Zilliz Cloud 提供的策略内容复制并粘贴到脚本编辑器中。
以下是一个示例脚本策略。具体的策略内容，请以 Zilliz Cloud 控制台中<strong>创建权限策略（RAM Policy）</strong>步骤提供的内容为准。

    ```json
    {
      "Version": "1",
      "Statement": [
        {
          "Effect": "Allow",
          "Action": [
            "oss:ListObjects",
            "oss:GetObject",
            "oss:PutObject",
            "oss:GetBucketLocation",
            "oss:HeadBucket"
          ],
          "Resource": [
            "acs:oss:oss-*:*:$bucket",
            "acs:oss:oss-*:*:$bucket/*"
          ]
        }
      ]
    }
    ```

    <Admonition type="info" title="说明">

    - `$bucket` 应替换为您实际的 OSS 存储空间名称。

    - 上述示例中包含了读和写两种权限，适用于将备份文件、审计日志或访问日志导出到 Volume 的场景。您也可以创建只读的集成，只需从上述示例中移除 `oss:PutObject` 即可。

    </Admonition>

1. 在**创建权限策略**页面，单击**确定**。

1. 在**创建权限策略**对话框，输入权限策略**名称**和**备注**，然后单击**确定**。

</Procedures>

## 步骤 4：创建 RAM 角色\{#step-4-create-iam-role}

创建 RAM 角色，并将[步骤 3](./integrate-with-alibaba-cloud-oss) 中定义的权限策略赋予该角色。

<Procedures>

1. 在  [RAM 控制台](https://ram.console.aliyun.com/)，选择**角色** > **创建角色**。

1. 在**创建角色**页面，选择可信实体类型为**阿里云账号**，然后单击**下一步**。

1. 设置角色信息并单击**完成**。有关详细配置，请参考[创建可信实体为阿里云账号的RAM角色](https://help.aliyun.com/zh/ram/user-guide/create-a-ram-role-for-a-trusted-alibaba-cloud-account)。

1. 在**创建完成**步骤，点击**为角色授权**。

1. 在角色详情页面，复制角色 **ARN**，并将该 ARN 填入 Zilliz Cloud 控制台中**创建 RAM 角色**步骤的 **角色 ARN** 字段。

    ![integrate-with-oss-4](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/integrate-with-oss-4.png "integrate-with-oss-4")

1. 在角色详情页面的**权限管理**页签，选择**新增授权**。

1. 在弹出的**新增授权**面板，搜索并选择[步骤 3](./integrate-with-alibaba-cloud-oss) 中创建的权限策略，然后点击**确认新增授权**，最后单击**关闭**。

1. 在角色详情页面的**信任策略**页签，编辑信任策略。将 Zilliz Cloud 控制台提供的 JSON 角色信任策略复制并粘贴到编辑器中。

    以下是示例角色信任策略。具体的策略内容，请以 Zilliz Cloud 控制台中<strong>创建权限策略（RAM Policy）</strong>步骤提供的内容为准。

    ```json
    {
      "Statement": [
        {
          "Action": "sts:AssumeRole",
          "Condition": {
            "StringEquals": {
              "sts:ExternalId": "zilliz-data-service"
            }
          },
          "Effect": "Allow",
          "Principal": {
            "RAM": [
              "acs:ram::1541183371417731:root"
            ]
          }
        }
      ],
      "Version": "1"
    }
    ```

1. 点击**保存信任策略**。然后继续执行[步骤 5](./integrate-with-alibaba-cloud-oss)。

    ![integrate-with-oss-5](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/integrate-with-oss-5.png "integrate-with-oss-5")

</Procedures>

## 步骤 5：校验并创建集成\{#step-5-validate-and-create-integration}

<Procedures>

1. 在 [Zilliz Cloud 控制台](https://cloud.zilliz.com.cn/login)，点击**校验集成**，验证当前配置的存储空间和 RAM 角色是否有效。

1. 校验通过后，点击**创建**。

</Procedures>

之后您便可以将备份文件导出到您的阿里云 OSS。有关导出的具体步骤，请参考[导出备份文件](./export-backup-files)。

## 调用接口创建存储集成\{#create-storage-integration-programmatically}

除了在 Zilliz Cloud 控制台上进行操作之外，您还可以调用接口创建存储集成。

<Procedures>

1. 创建 OSS 存储空间。

    更多详情，可参考上面的[设置 OSS 存储空间](./integrate-with-alibaba-cloud-oss#step-2-create-s3-bucket)小节或[创建存储空间](https://help.aliyun.com/zh/oss/user-guide/create-a-bucket-4)。

1. 生成鉴权材料。

    ```bash
    export BASE_URL="https://api.cloud.zilliz.com.cn"
    export TOKEN="YOUR_API_KEY"

    curl --request POST \
    --url "${BASE_URL}/v2/storageIntegrations/authorizationMaterials" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Request-Timeout: 5" \
    --header "Content-Type: application/json" \
    -d '{
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "regionId": "ali-cn-hangzhou",
        "bucketName": "zilliz-bucket-for-integration-0819"
    }'
    ```

    根据上述请求，Zilliz Cloud 会生成您在阿里云控制台上创建权限策略及 RAM 角色时所需的凭据。返回的响应如下：

    ```bash
    {
      "code": 0,
      "data": {
        "readonly": "{...}",
        "readwrite": "{...}",
        "ramPolicy": "{...}",
        "trustPolicy": "{...}",
        "zillizAccount": "306787409409",
        "externalId": "zilliz-external-AbCdEf12345678"
      }
    }
    ```

    关于请求及响应中各字段的说明，可以参考[生成 Storage Integration 授权材料](/reference/restful/generate-storage-integration-authorization-materials-v2)。

1. 使用返回的 `readonly`、`readwrite`、`ramPolicy`、`trustPolicy` 及 `zillizAccount` 创建 RAM 角色，并为其添加必要的权限，使其可以操作您的 OSS 存储空间。

    请记录下已创建的 RAM 角色 ARN，其格式类似 `acs:ram::1234567890123456:root`。关于如何创建 RAM 角色，可以参考[创建权限策略](./integrate-with-alibaba-cloud-oss#step-3-create-iam-policy)及[创建 RAM 角色](./integrate-with-alibaba-cloud-oss#step-4-create-iam-role)两小节的内容。

1. 验证使用上述凭据创建的 RAM 角色是否可以正常访问您的 OSS 存储空间。

    在请求中，您需要将 `externalCred.roleArn` 设置为上一步获得的 RAM 角色 ARN，并将 `externalCred.externalId` 设置为生成的授权材料中的 `externalId`。

    ```bash
    curl --request POST \
    --url "${BASE_URL}/v2/storageIntegrations/validate" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Request-Timeout: 5" \
    --header "Content-Type: application/json" \
    -d '{
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "regionId": "ali-cn-hangzhou",
        "bucketName": "my-bucket",
        "externalCred": {
            "roleArn": "acs:ram::1234567890123456:root",
            "externalId": "zilliz-external-AbCdEf12345678"
        }
    }'
    ```

    验证成功的响应如下：

    ```bash
    {
        "code": 0,
        "data": {
            "success": true,
            "message": ""
        }
    }
    ```

    关于请求及响应中各字段的说明，可以参考[校验 Storage Integration](/reference/restful/validate-storage-integration-v2)。

1. 创建存储集成。

    此请求在验证请求的基础上增加了 `description` 参数。

    ```bash
    curl --request POST \
    --url "${BASE_URL}/v2/storageIntegrations" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Request-Timeout: 5" \
    --header "Content-Type: application/json" \
    -d '{
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "name": "analytics-oss",
        "description": "Alibaba OSS bucket for external tables",
        "regionId": "ali-cn-hangzhou",
        "bucketName": "my-bucket",
        "externalCred": {
            "roleArn": "acs:ram::1234567890123456:root",
            "externalId": "zilliz-external-AbCdEf12345678"
        }
    }'
    ```

    上述请求的响应格式如下：

    ```bash
    {
        "code": 0,
        "data": {
            "integrationId": "integ-xxxxxxxxxxxxxxxxxxx",
            "name": "analytics-oss"
        }
    }
    ```

    关于请求及响应中各字段的说明，可以参考[创建 Storage Integration](/reference/restful/create-storage-integration-v2)。

</Procedures>

## 管理集成\{#manage-integrations}

集成添加完成后，您可以查看其详细信息或根据需要删除该集成。

![integrate-with-oss-6](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/integrate-with-oss-6.png "integrate-with-oss-6")

<Procedures>

1. 进入目标项目，在左侧导航栏中点击 **集成中心**。

1. 选择对应的对象存储服务，进入集成配置列表。

1. 找到目标配置，点击其 **操作** 列中的 **...**。

1. 选择 **查看详情** 以查看配置信息，或选择 **删除** 以删除该配置。

</Procedures>

### 获取集成 ID\{#obtain-the-integration-id}

如果您需要使用 RESTful API 接口导出文件到您集成到 Zilliz Cloud 的对象存储桶中，您可以单击**查看详情**查看该对象存储桶的集成详情并复制该桶的集成 ID。

除此之外，您还可以执行如下命令获取集成 ID。

```bash
export TOKEN="YOUR_API_KEY"

curl --request GET \
--url "${BASE_URL}/v2/storageIntegrations?projectId=proj-xxxxxxxxxxxxxxxxxxxxxx" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json"
```

上述请求的响应如下：

```bash
{
    "code": 0,
    "data": {
        "storageIntegrations": [
            {
                "integrationId": "integ-xxxxxxxxxxxxxxxxxxx",
                "name": "analytics-oss",
                "status": "ACTIVE",
                "message": "",
                "regionId": "ali-cn-hangzhou",
                "bucketName": "my-bucket"
            }
        ],
        "count": 1,
        "currentPage": 1,
        "pageSize": 10
    }
}
```

关于请求及响应中各字段的说明，可以参考[列出 Storage Integration](/reference/restful/list-storage-integrations-v2)。

### 查看集成详情\{#view-integration-details}

您还可以执行如下命令查看指定集成的详情。

```bash
export integrationId="integ-xxxxxxxxxxxxxxxxxxx"

curl --request GET \
--url "${BASE_URL}/v2/storageIntegrations/${integrationId}" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json"
```

上述请求的响应如下：

```bash
{
    "code": 0,
    "data": {
        "integrationId": "integ-xxxxxxxxxxxxxxxxxxx",
        "name": "analytics-oss",
        "description": "Alibaba OSS bucket for external tables",
        "status": "ACTIVE",
        "message": "",
        "regionId": "ali-cn-hangzhou",
        "bucketName": "my-bucket",
        "externalCred": {
            "roleArn": "acs:ram::1234567890123456:root",
            "externalId": "zilliz-external-AbCdEf12345678"
        },
        "createTime": "2024-07-30T16:49:50Z"
    }
}
```

关于请求及响应中各字段的说明，可以参考[查看 Storage Integration](/reference/restful/describe-storage-integration-v2)。

### 删除集成\{#delete-storage-integration}

除了可以在 Zilliz Cloud 控制台上单击删除按钮之外，您还可以执行如下命令来删除指定集成。

```bash
export integrationId="integ-xxxxxxxxxxxxxxxxxxx"

curl --request DELETE \
--url "${BASE_URL}/v2/storageIntegrations/${integrationId}" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json"
```

上述请求的响应如下：

```bash
{
    "code": 0,
    "data": {
        "integrationId": "integ-xxxxxxxxxxxxxxxxxxx",
        "name": "analytics-oss"
    }
}
```

关于请求及响应中各字段的说明，可以参考[删除 Storage Integration](/reference/restful/delete-storage-integration-v2)。
</include>
<include target="paas">
本文介绍如何授权阿里云 BYOC 项目访问外部 OSS Bucket。您需要在 Bucket 所属阿里云账号中创建 RAM 权限策略和 RAM 角色，并使用 Zilliz Cloud 生成的可信主体与 External ID 配置信任策略。

<Admonition type="info" title="说明">

Zilliz Cloud 通过 STS 扮演您创建的 RAM 角色，并使用短期凭证访问指定 Bucket。请勿向 Zilliz Cloud 提供阿里云账号或 RAM 用户的 AccessKey。

</Admonition>

## 访问流程\{#access-flow}

![SRysw6rYahYMBPbvJu8cnfgYn4g](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/SRysw6rYahYMBPbvJu8cnfgYn4g.png)

## 开始前准备\{#before-you-start}

请确保：

- 阿里云 BYOC 数据面处于运行状态。

- 您在 Zilliz Cloud 项目中拥有 Organization Owner 或 Project Admin 权限。

- 您可以在 Bucket 所属阿里云账号中创建自定义 RAM 权限策略和 RAM 角色。

- 目标 OSS Bucket 已创建，并与将访问它的 BYOC 数据面位于同一地域。

<Admonition type="info" title="说明">

创建集成时选择的 Zilliz Cloud 地域必须与 OSS Bucket 地域一致。请使用 OSS Region ID，例如 `cn-hangzhou`，不要填写 Endpoint 或可用区。

</Admonition>

## 步骤 1：在 Zilliz Cloud 中发起集成\{#start-integration}

<Procedures>

1. 登录 [Zilliz Cloud 控制台](https://cloud.zilliz.com.cn)。

1. 打开目标阿里云 BYOC 项目，在左侧导航中选择**集成**。

1. 找到**阿里云对象存储服务（OSS）**，单击**添加配置**。

1. 输入唯一的**配置名称**和可选的**配置描述**。

1. 选择 **Bucket 权限**：

    - **只读**：用于 External Volume 或 External Collection。

    - **读写**：用于 Backup Export、Audit Log 或 Access Log 转发。

1. 单击**下一步**。

</Procedures>

## 步骤 2：指定外部 OSS Bucket\{#specify-bucket}

<Procedures>

1. 在 **Zilliz Cloud 集群地域**中选择将访问 Bucket 的 BYOC 数据面地域。

1. 打开 [OSS 管理控制台](https://oss.console.aliyun.com/bucket)，确认目标 Bucket 位于同一地域；如尚未创建，请先创建 Bucket。

1. 在 **Bucket 名称**中仅输入 Bucket 名称。不要输入 `oss://`、Endpoint、对象前缀或结尾斜杠。

1. 单击**下一步**。

</Procedures>

## 步骤 3：创建 RAM 权限策略\{#permission-policy}

<Procedures>

1. 打开 [RAM 访问控制 > 权限策略](https://ram.console.aliyun.com/policies)。

1. 单击**创建权限策略**，切换到**脚本编辑**。

1. 复制 Zilliz Cloud 中生成的 JSON 策略并粘贴到编辑器。以下为**读写**示例。

1. 将 `<BUCKET_NAME>` 替换为步骤 2 中的 Bucket 名称，然后保存策略。

    ```json
    {
      "Version": "1",
      "Statement": [
        {
          "Effect": "Allow",
          "Action": [
            "oss:ListObjects",
            "oss:GetObject",
            "oss:PutObject",
            "oss:GetBucketLocation",
            "oss:HeadBucket"
          ],
          "Resource": [
            "acs:oss:oss-*:*:<BUCKET_NAME>",
            "acs:oss:oss-*:*:<BUCKET_NAME>/*"
          ]
        }
      ]
    }
    ```

    | 权限 | 用途 | 只读 | 读写 |
    | --- | --- | --- | --- |
    | `oss:ListObjects` | 列举 Bucket 中的对象和前缀。 | 需要 | 需要 |
    | `oss:GetObject` | 读取目标对象。 | 需要 | 需要 |
    | `oss:PutObject` | 写入导出文件或转发日志。 | 不需要 | 需要 |
    | `oss:GetBucketLocation` | 校验 Bucket 所在地域。 | 需要 | 需要 |
    | `oss:HeadBucket` | 检查 Bucket 是否存在且可访问。 | 需要 | 需要 |

    <Admonition type="info" title="说明">

    如果步骤 1 选择了**只读**，请使用 Zilliz Cloud 控制台生成的策略；该策略不包含 `oss:PutObject`。不要在控制台生成的策略之外扩大资源或操作范围。

    </Admonition>

</Procedures>

## 步骤 4：创建 RAM 角色并绑定权限策略\{#ram-role}

<Procedures>

1. 打开 [RAM 访问控制 > 角色](https://ram.console.aliyun.com/roles)，单击**创建角色**。

1. 选择**信任主体类型：云账号**。先按页面要求创建角色；下一步将使用 Zilliz Cloud 提供的精确信任主体更新信任策略。

1. 输入角色名称，例如 `ZillizExternalBucketRole`，完成创建。

1. 在角色详情页单击**新增授权**，绑定步骤 3 创建的自定义 RAM 权限策略。

1. 复制角色 ARN，并粘贴到 Zilliz Cloud 的**角色 ARN**字段。

    ```plaintext
    acs:ram::<CUSTOMER_ACCOUNT_ID>:role/<ROLE_NAME>
    ```

</Procedures>

## 步骤 5：配置角色信任策略\{#trust-policy}

<Procedures>

1. 在 RAM 角色详情页打开**信任策略**页签，单击**编辑信任策略**并切换到脚本编辑。

1. 返回 Zilliz Cloud，复制当前集成生成的 **Zilliz Cloud RAM 角色 ARN**和唯一 **External ID**。

1. 将这两个值填入下方信任策略并保存。不要修改 `Principal.RAM` 或 `sts:ExternalId` 的结构。

    ```json
    {
      "Statement": [
        {
          "Action": "sts:AssumeRole",
          "Effect": "Allow",
          "Principal": {
            "RAM": [
              "<ZILLIZ_CLOUD_RAM_ROLE_ARN>"
            ]
          },
          "Condition": {
            "StringEquals": {
              "sts:ExternalId": "<EXTERNAL_ID_FROM_ZILLIZ_CLOUD>"
            }
          }
        }
      ],
      "Version": "1"
    }
    ```

    <Admonition type="info" title="说明">

    不要复用其他项目、地域或 Bucket Integration 的角色 ARN 或 External ID。External ID 用于防止跨账号角色扮演中的 confused deputy 风险。

    </Admonition>

</Procedures>

## 步骤 6：校验并添加集成\{#validate}

<Procedures>

1. 返回 Zilliz Cloud，单击**校验集成**。

1. 如果 RAM 策略刚刚保存，请等待权限传播后重试校验。

1. 状态变为**校验成功**后，单击**添加**。该 OSS Bucket Integration 可供同一 Zilliz Cloud 项目和地域中的受支持工作流使用。

</Procedures>

## 安全建议\{#security}

- 为每个外部 Bucket 创建独立 RAM 角色和独立权限策略。

- 信任策略只允许 Zilliz Cloud 显示的具体 RAM 角色扮演，不要信任整个 Zilliz Cloud 阿里云账号。

- 始终保留 External ID 条件，并为每个集成使用不同的 External ID。

- 只读场景不要授予 `oss:PutObject`；任何场景都无需授予删除 Bucket、删除对象或管理 ACL 的权限。

- 若 Bucket 使用 KMS 加密、访问点、资源目录管控策略或防火墙，请另外确认这些策略允许目标数据路径。

## 问题排查\{#troubleshooting}

| 校验结果 | 可能原因 | 检查项 |
| --- | --- | --- |
| `assume role failed` | 角色 ARN、可信主体或 External ID 不匹配。 | 逐字符核对客户角色 ARN、`Principal.RAM` 和 `sts:ExternalId`，不要添加空格或复用旧值。 |
| `bucket region not match` | Bucket 地域与所选 BYOC 数据面地域不同。 | 在 OSS 控制台核对 Region ID，并在 Zilliz Cloud 选择完全相同的地域。 |
| `check bucket failed` | 角色缺少读取 Bucket 元数据的权限。 | 检查 `oss:GetBucketLocation`、`oss:HeadBucket` 及 Bucket Resource。 |
| 校验成功，但后续任务无法读写 | 对象权限与所选用途不一致，或有其他管控策略显式拒绝。 | 检查 `oss:GetObject`、`oss:ListObjects` 和读写场景中的 `oss:PutObject`。 |
</include>
