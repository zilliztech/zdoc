---
title: "zillizcloud_cluster（资源） | Cloud"
slug: /terraform/resources/zillizcloud_cluster
sidebar_label: "zillizcloud_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理集群的 Zilliz Cloud Terraform Provider 资源。如果未指定 'plan'、'cu_size' 和 'cu_type'，则会创建免费集群。 | Cloud"
sidebar_position: 7
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster（资源）

用于管理集群的 Zilliz Cloud Terraform Provider 资源。如果未指定 'plan'、'cu_size' 和 'cu_type'，则会创建免费集群。

## 示例\{#example-usage}

```terraform
terraform {
  required_providers {
    zillizcloud = {
      source = "zilliztech/zillizcloud"
    }
  }
}

provider "zillizcloud" {
}

data "zillizcloud_project" "default" {
  # Fetching the default project information to be used in cluster provisioning
}

resource "zillizcloud_cluster" "free_plan_cluster" {
  cluster_name = "Cluster-01"                        # The name of the cluster
  plan         = "Free"                              # The service plan for the cluster The name of the cluster
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}

resource "zillizcloud_cluster" "serverless_plan_cluster" {
  cluster_name = "Cluster-02"                        # The name of the cluster
  plan         = "Serverless"                        # The service plan for the cluster# The name of the cluster
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}


resource "zillizcloud_cluster" "standard_plan_cluster" {
  cluster_name = "Cluster-03"                        # The name of the cluster
  region_id    = "aws-us-east-2"                     # The region where the cluster will be deployed
  plan         = "Standard"                          # The service plan for the cluster
  cu_size      = 1                                   # The size of the compute unit
  cu_type      = "Performance-optimized"             # The type of compute unit, optimized for performance
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}


resource "zillizcloud_cluster" "enterprise_plan_cluster" {
  cluster_name = "Cluster-04"                        # The name of the cluster
  region_id    = "aws-us-east-2"                     # The region where the cluster will be deployed
  plan         = "Enterprise"                        # The service plan for the cluster
  cu_size      = 1                                   # The size of the compute unit
  cu_type      = "Performance-optimized"             # The type of compute unit, optimized for performance
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}

# Choose a version offered in the target region at creation.
resource "zillizcloud_cluster" "versioned_cluster" {
  cluster_name = "Cluster-versioned"
  region_id    = "aws-us-east-2"
  plan         = "Enterprise"
  cu_type      = "Performance-optimized"
  cu_size      = 1
  project_id   = data.zillizcloud_project.default.id
  version = {
    milvus_version = "3.0.x"
    channel        = "PUBLIC_PREVIEW"
  }
}

# Create a cluster with CU autoscaling enabled from the start
resource "zillizcloud_cluster" "autoscaling_cluster" {
  cluster_name = "Cluster-05"
  region_id    = "aws-us-east-2"
  plan         = "Enterprise"
  cu_type      = "Performance-optimized"
  project_id   = data.zillizcloud_project.default.id
  cu_settings = {
    dynamic_scaling = {
      min = 2
      max = 8
    }
  }
}

# Create a cluster with both CU and replica autoscaling
resource "zillizcloud_cluster" "full_autoscaling_cluster" {
  cluster_name = "Cluster-06"
  region_id    = "aws-us-east-2"
  plan         = "Enterprise"
  cu_type      = "Performance-optimized"
  project_id   = data.zillizcloud_project.default.id
  cu_settings = {
    dynamic_scaling = {
      min = 2
      max = 8
    }
  }
  replica_settings = {
    dynamic_scaling = {
      min = 1
      max = 3
    }
  }
}

# Create a dedicated cluster and disable its public address.
# NOTE: disabling the public address requires a private link (Enterprise plan or
# higher). Private link setup is asynchronous: after registering a
# zillizcloud_private_endpoint, wait until the cluster's private_link_address is
# populated before setting public_address_enabled = false, otherwise the apply
# will fail with a clear error and you can simply re-apply a few minutes later.
resource "zillizcloud_cluster" "private_only_cluster" {
  cluster_name           = "Cluster-06"
  region_id              = "aws-us-east-2"
  plan                   = "Enterprise"
  cu_size                = 1
  cu_type                = "Performance-optimized"
  project_id             = data.zillizcloud_project.default.id
  public_address_enabled = false
}

# Use an AVAILABLE Azure CMEK integration registered in the target project and region.
# Its key_identifier must be a versionless URL: https://<vault>.vault.azure.net/keys/<key>.
variable "azure_cmek_integration_id" {
  type        = string
  description = "ID of an existing Azure CMEK integration."
}

variable "azure_cmek_cluster_version" {
  type = object({
    milvus_version = string
    channel        = string
  })
  description = "A Milvus version and channel supporting CMEK in the integration's region."
}

data "zillizcloud_customer_managed_encryption_key" "azure" {
  id = var.azure_cmek_integration_id

  lifecycle {
    postcondition {
      condition     = self.status == "AVAILABLE"
      error_message = "The Azure CMEK integration must be AVAILABLE before creating the cluster."
    }
  }
}

resource "zillizcloud_cluster" "azure_cmek_cluster" {
  cluster_name   = "Azure-CMEK-cluster"
  project_id     = data.zillizcloud_customer_managed_encryption_key.azure.project_id
  region_id      = data.zillizcloud_customer_managed_encryption_key.azure.region_id
  key_identifier = data.zillizcloud_customer_managed_encryption_key.azure.key_identifier
  plan           = "Enterprise"
  cu_size        = 1
  cu_type        = "Performance-optimized"
  version        = var.azure_cmek_cluster_version
}
```

## Schema\{#schema}

- `aws_cse_key_arn` (字符串)\
    key_identifier 的旧版别名。所有云均继续支持现有配置和 state。新配置请优先使用 key_identifier。如果同时配置这两个字段，则它们的值必须一致；对同一个密钥切换字段名称不会更改集群。生效的密钥在创建后不可更改。
- `bucket_info` (属性)\
    集群的存储桶信息。仅用于 BYOC 集群。
    - `bucket_name` (字符串) **必填**\
        用于集群的存储桶名称。
    - `prefix` (字符串)\
        集群在存储桶中使用的前缀。若未提供，集群将使用存储桶的根目录。
- `cluster_name` (字符串) **必填**\
    要创建的集群名称。它是一个不超过 32 个字符的字符串。
- `connect_address` (字符串) **只读**\
    用于连接集群的端点。对于 Free、Serverless 和 Dedicated 集群，这是可从互联网访问的公网端点；对于 BYOC 集群，这是您的 VPC 内的内部地址。
- `create_time` (字符串) **只读**\
    集群的创建时间。
- `cu_settings` (属性)\
    集群的查询 CU（计算单元）扩展配置。cu_settings 和 cu_size 不能同时设置。
    - `dynamic_scaling` (属性)\
        查询 CU（计算单元）的动态扩展配置。
        - `max` (数字)\
            自动扩展的查询 CU（计算单元）最大数量。必须大于或等于 min。
        - `min` (数字)\
            自动扩展的查询 CU（计算单元）最小数量。必须至少为 1。
    - `schedule_scaling` (属性 列表)\
        查询 CU（计算单元）的定时扩展配置。允许您使用 cron 表达式安排在特定时间进行 CU 扩展。
        - `cron` (字符串) **必填**\
            用于定义定时扩展执行时间的 Cron 表达式。
        - `target` (数字) **必填**\
            定时扩展的目标查询 CU（计算单元）数量。必须至少为 1。
        - `timezone` (字符串)\
            cron 表达式的时区。默认为 Etc/UTC。
- `cu_size` (数字)\
    要创建的集群使用的 CU 规格。它是一个 1 到 256 之间的整数。
- `cu_type` (字符串)\
    要创建的 Zilliz Cloud 集群使用的 CU 类型。可选项为 Performance-optimized、Capacity-optimized 和 Tiered-storage。
- `description` (字符串) **只读**\
    集群的可选描述。
- `desired_status` (字符串)\
    集群的期望状态。可选值为 RUNNING 和 SUSPENDED。默认为 RUNNING。
- `id` (字符串) **只读**\
    集群标识符
- `key_identifier` (字符串)\
    Dedicated 集群的加密密钥标识符：AWS KMS 密钥 ARN、GCP CryptoKey 资源名称，或无版本的 Azure AES Key Vault 密钥 URL。该密钥必须已在同一项目和地域中注册为 AVAILABLE 状态的 CMEK 集成。在满足后端资格条件的前提下，支持 SaaS 和 BYOC。创建后不可更改；在已有集群上省略两个密钥字段，可在就地更新期间保留其密钥。替换已加密的集群时（例如版本或项目发生变更），请显式设置 key_identifier（或设置 "" 以创建不加密的替换集群）。旧版别名 aws_cse_key_arn 会以相同的值保留在 state 中。导入时，只有当集群 API 返回该密钥时才能将其恢复。
- `labels` (映射 of 字符串)\
    要分配给集群的标签映射。标签是可用于组织和分类集群的键值对。
- `load_balancer_security_groups` (集合 of 字符串)\
    要与集群负载均衡器关联的安全组 ID 集合。
- `milvus_version` (字符串) **只读**\
    集群当前报告的 Milvus 版本系列。
- `password` (字符串) **只读**\
    默认生成的集群用户密码。该密码不会再次显示，请妥善记录并安全存储。
- `plan` (字符串)\
    Zilliz Cloud 服务的套餐等级。可选项为 Serverless、Standard 和 Enterprise。
- `private_link_address` (字符串) **只读**\
    集群的私有端点。您可以设置 PrivateLink，以允许同一云地域中的 VPS 访问您的集群。
- `project_id` (字符串) **必填**\
    要创建集群的项目 ID。
- `prompt` (字符串) **只读**\
    指示此操作成功的说明。
- `public_address_enabled` (布尔值)\
    是否启用集群的公网地址。省略该属性时，Provider 仅跟踪当前值而不对其进行管理——新建集群在 API 侧默认启用公网地址，且带外更改（例如通过控制台进行的更改）会被保留。如需以声明式方式管理该值，请显式指定。仅 Dedicated（非 BYOC）集群具有公网地址；禁用后，集群只能通过其 PrivateLink 地址访问。禁用公网地址需要已启用且处于活跃状态的 PrivateLink（Enterprise 套餐或更高版本）；请注意，PrivateLink 的设置是异步的，因此新注册的 `zillizcloud_private_endpoint` 可能需要等待几分钟后才能禁用公网地址。此属性不适用于 BYOC 集群（其没有公网地址）；在 BYOC 集群上配置此属性会导致错误。
- `region_id` (字符串)\
    要创建集群的地域 ID。除非在 Provider 中配置了 region_id，否则为必填项。若省略，则使用 Provider 的 region_id。
- `replica` (数字)\
    集群的副本数量。若省略，则使用 API 的默认值/当前值。
- `replica_settings` (属性)\
    集群的查询 CU 副本扩展配置。replica_settings 和 replica 不能同时设置。
    - `dynamic_scaling` (属性)\
        查询 CU 副本的动态扩展配置。
        - `max` (数字)\
            自动扩展的查询 CU 副本最大数量。必须大于或等于 min。
        - `min` (数字)\
            自动扩展的查询 CU 副本最小数量。必须至少为 1。
    - `schedule_scaling` (属性 列表)\
        查询 CU 副本的定时扩展配置。允许您使用 cron 表达式安排在特定时间进行副本扩展。
        - `cron` (字符串) **必填**\
            用于定义定时扩展执行时间的 Cron 表达式。
        - `target` (数字) **必填**\
            定时扩展的目标查询 CU 副本数量。必须至少为 1。
        - `timezone` (字符串)\
            cron 表达式的时区。默认为 Etc/UTC。
- `status` (字符串)\
    集群的当前状态。可选值为 RUNNING、SUSPENDING、SUSPENDED 和 RESUMING。
- `timeouts` (块)
    - `create` (字符串)\
        超时默认为 45 分钟。接受由数字和单位后缀组成、可[解析为时长](https://pkg.go.dev/time#ParseDuration)的字符串，例如 "30s" 或 "2h45m"。有效的时间单位包括 "s"（秒）、"m"（分钟）和 "h"（小时）。
    - `update` (字符串)\
        超时默认为 30 分钟。接受由数字和单位后缀组成、可[解析为时长](https://pkg.go.dev/time#ParseDuration)的字符串，例如 "30s" 或 "2h45m"。有效的时间单位包括 "s"（秒）、"m"（分钟）和 "h"（小时）。
- `username` (字符串) **只读**\
    默认生成的集群用户名。
- `version` (属性)\
    创建 Dedicated 集群时选择的 Milvus 版本。在现有集群上添加、移除或更改此选择会计划执行资源替换，从而可能删除集群数据。对于需要保留的现有集群或已导入集群，请保持此项未设置。请使用集群升级工作流更改其运行版本。
    - `channel` (字符串) **必填**\
        所选 Milvus 版本的发布通道。
    - `milvus_version` (字符串) **必填**\
        Milvus 版本系列，例如 `2.6.x`。