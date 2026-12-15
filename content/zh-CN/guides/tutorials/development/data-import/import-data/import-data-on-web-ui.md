---
title: "通过 Web 控制台导入 | Cloud"
slug: /import-data-on-web-ui
sidebar_label: "通过 Web 控制台导入"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "本文介绍如何通过 Zilliz Cloud Web 控制台将数据导入现有 Collection 中。 | Cloud"
type: origin
token: zh-import-data-on-web-ui
sidebar_position: 117
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/import-data-on-web-ui/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 通过 Web 控制台导入

本文介绍如何通过 Zilliz Cloud Web 控制台将数据导入现有 Collection 中。

## 开始前\{#before-you-start}

请确保已完成以下步骤：

- 已创建集群。详情请参见[创建 On-Demand 集群](./create-lake-search-cluster)。

- 已按照格式准备需要导入的数据。更多详情，请参阅[支持的对象存储](./data-import-storage-options)和[支持的数据格式](./data-import-format-options)。

- 已创建 Collection，且该 Collection 的 Schema 与示例数据集相匹配。详情请参见[创建 Collection](./manage-collections-sdks)。

## 导入数据\{#import-data-on-the-web-ui}

数据文件准备好后，您可以直接从本地导入，也可以先将文件上传到对象存储桶（如阿里云 OSS），然后进行远程导入。

<Admonition type="info" title="说明">

- 在同一个 Collection 下，导入任务队列中最多可以同时包含 10 条运行中或等待中的任务。

- Zilliz Cloud 界面支持上传本地 JSON 或 Parquet 文件的最大大小为 1 GB。 如需上传更大的文件，我们推荐通过对象存储桶进行导入。有关情况，可以查看[支持的对象存储](./data-import-storage-options)。如果您在导入数据过程中遇到任何问题，请[提交工单](https://support.zilliz.com.cn/hc/zh-cn)。

</Admonition>

### 导入本地文件\{#local-file}

Zilliz Cloud 支持上传本地 JSON 或 Parquet 文件。如果您的数据格式为 Numpy，请通过[对象存储桶](./import-data-on-web-ui#remote-files-from-an-object-storage-bucket)进行导入。

要导入数据，您可以将本地文件拖放到上传区域中，或单击**上传文件**并选择文件。

<Supademo id="cme9uc5b54igsh3pyto6qzsep" title=""  />

<Procedures>

1. 进入目标 Collection 的详情页面，点击 **导入数据**。

1. 在弹出的对话框中，选择目标 Partition。

1. 选择 **本地文件** 作为数据位置，并选择 **数据格式**。

1. 上传需要导入的文件。

1. 点击 **导入**。

</Procedures>

### 从对象存储桶中导入远程文件\{#remote-files-from-an-object-storage-bucket}

要导入远程文件，您需要先将其上传到远程存储桶。您可以使用[BulkWriter 工具](./use-bulkwriter)将原始数据转换为支持的格式并将结果文件上传。

上传准备好的文件到远程存储桶后，您只需选择对象存储服务，并填写文件所在路径及存储桶的访问凭证，Zilliz Cloud 将会从您的存储桶中拉取数据。

根据您的数据安全需求，在导入数据时可以选择使用长期凭证或会话令牌。

 有关获取凭证的更多信息，请参见：

- 阿里云：[获取单个或多个文件的 URL](https://help.aliyun.com/zh/oss/user-guide/how-to-obtain-the-url-of-a-single-object-or-the-urls-of-multiple-objects?spm=a2c4g.11186623.0.i18) 和[创建 Access Key](https://help.aliyun.com/zh/ram/user-guide/create-an-accesskey-pair)。

- 腾讯云：[导出对象 URL](https://www.tencentcloud.com/zh/document/product/436/42391) 和[临时密钥生成及使用指引](https://cloud.tencent.com/document/product/598/40488)。

- 亚马逊云科技：[使用预签名 URL 共享对象](https://docs.amazonaws.cn/AmazonS3/latest/userguide/ShareObjectPreSignedURL.html)和[使用长期凭证进行身份验证](https://docs.amazonaws.cn/sdkref/latest/guide/access-iam-users.html)。

根据您的数据安全需求，您也可以使用 [临时 Token](/docs/faq-data-import#can-i-use-session-tokens-when-importing-data-from-an-object-storage-service)。

<Admonition type="info" title="说明">

Zilliz Cloud 允许您将数据从任意对象存储导入到任意 Zilliz Cloud 集群，不用考虑托管集群的云服务商。例如，您可以将存储在阿里云上的数据导入到部署在腾讯云上的集群。

但是，Zilliz Cloud 仍旧建议您从与目标集群位于相同云服务商相同云地域的对象存储桶中导入数据，以获得低时延、高稳定的数据操作体验。

</Admonition>

<Supademo id="cme9ujdvy023mz40hswufsrd8" title=""  />

<Procedures>

1. 进入目标 Collection 的详情页面，点击 **导入数据**。

1. 在弹出的对话框中，选择目标 Partition。

1. 选择 **对象存储服务** 作为数据位置，并选择 **数据格式**。

1. 输入对象存储 URL 和访问凭证。

1. 点击 **导入**。

</Procedures>

### 导入存储在 Volume 中的文件\{#files-uploaded-to-a-volume}

如果您的本地文件大小超过 1 GB，您可以先将其上传到 Volume 中，然后通过 Volume 导入数据。

上传准备好的文件到 Volume 后，您只需选择相应的 Volume，并填写文件所在路径。

<Supademo id="cmimi9sf2gidjb7b4q3lph3k8" title=""  />

<Procedures>

1. 进入目标 Collection 的详情页面，切换至 **数据** 页签。

1. 点击 **导入数据**。

1. 在弹出的对话框中，选择 **Volume** 作为 **数据位置**。

1. 选择 **数据格式** 和存放数据的 **Volume**。

1. 输入文件或文件夹路径。您可以从 **Volumes** 页面复制该路径。

1. 点击 **导入**。

</Procedures>

## 结果验证\{#verify-the-result}

单击**导入**后，Zilliz Cloud 会生成一条导入任务。您可以前往[任务中心](./view-activities)查看导入进度及任务详情。

## 支持的导入路径\{#supported-object-paths}

关于导入路径需遵循的格式要求，可查看[支持的对象存储](./data-import-storage-options)。

## 常见问题 \{#faq}

**使用 External Volume 与直接从外部存储中导入数据有何不同？**

两种方式都允许您从外部的云服务对象存储中导入数据。不同之处在于：

-  External Volume 通过[存储集成](./integrate-with-alibaba-cloud-oss)来管理凭证。凭证只需配置一次，即可在多个 Volume 和操作中复用。数据工程师无需直接接触云存储密钥。

- 直接从外部存储导入时，需要在每次导入请求中提供凭证（access key、secret key）。这种方式更适合一次性导入，但不具备凭证隔离和复用能力。

## 推荐阅读\{#related-topics}

- [支持的对象存储](./data-import-storage-options)

- [支持的数据格式](./data-import-format-options)

- [使用 BulkWriter](./use-bulkwriter)

- [通过 RESTful API 导入](./import-data-via-restful-api)

- [通过 SDK 导入](./import-data-via-sdks)
