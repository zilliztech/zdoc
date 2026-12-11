---
title: "zillizcloud_byoc_i_project (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_byoc_i_project
sidebar_label: "zillizcloud_byoc_i_project"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "BYOC-I Project resource for managing bring-your-own-cloud operator projects. | Cloud"
sidebar_position: 3
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_i_project (Resource)

BYOC-I Project resource for managing bring-your-own-cloud operator projects.

## Example Usage\{#example-usage}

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




resource "zillizcloud_byoc_i_project_settings" "this" {

  cloud_provider = "aws"
  region         = "aws-us-west-2"
  project_name   = "byoc-zilliz-test"

  instances = {
    core = {
      vm    = "m6i.2xlarge"
      count = 3
    }

    fundamental = {
      vm        = "m6i.2xlarge"
      min_count = 1
      max_count = 1
    }

    search = {
      vm        = "m6id.4xlarge"
      min_count = 1
      max_count = 1
    }

    index = {
      vm        = "m6i.2xlarge"
      min_count = 2
      max_count = 2
    }

    auto_scaling = true
    arch         = "X86"
  }

}


resource "zillizcloud_byoc_i_project_agent" "this" {
  project_id    = zillizcloud_byoc_i_project_settings.this.project_id
  data_plane_id = zillizcloud_byoc_i_project_settings.this.data_plane_id
}

resource "zillizcloud_byoc_i_project" "this" {

  lifecycle {
    ignore_changes = [data_plane_id, project_id, aws, ext_config]
  }

  data_plane_id = zillizcloud_byoc_i_project_settings.this.data_plane_id
  project_id    = zillizcloud_byoc_i_project_settings.this.project_id

  aws = {

    region = "aws-us-west-2"

    network = {
      vpc_id = "vpc-0a9a08f81e27c2b69"

      subnet_ids         = ["subnet-0d352e35a68f2f7c7", "subnet-03d0d894d05e0b87b", "subnet-08cf896411a229c8e"]
      security_group_ids = ["sg-02f41431f91303644"]
      vpc_endpoint_id    = "vpce-12345678"
    }

    role_arn = {
      storage       = "arn:aws:iam::999999999999:role/zilliz-stack-17d586-ZillizStorageRole-1jSYHHFWhGkz"
      eks           = "arn:aws:iam::999999999999:role/zilliz-stack-17d586-ZillizEKSRole-D27XZP0XK5do"
      cross_account = "arn:aws:iam::999999999999:role/zilliz-stack-17d586-ZillizBootstrapRole-DAyuQSLZEN9g"
    }

    storage = {
      bucket_id = "zilliz-s3-0af21b"
    }

  }

  depends_on = [zillizcloud_byoc_i_project_settings.this, zillizcloud_byoc_i_project_agent.this]
}
```

## Schema\{#schema}

- `ali` (Attributes)\
    Customer-owned Aliyun ACK resources for BYOC-I. Requires the Aliyun registration backend.
    - `account_id` (String) **Required**\
        account id
    - `ack_cluster_id` (String) **Required**\
        ack cluster id
    - `bucket_id` (String) **Required**\
        bucket id
    - `endpoint_id` (String)\
        endpoint id
    - `maintenance_role_arn` (String) **Required**\
        maintenance role arn
    - `node_role_arn` (String) **Required**\
        node role arn
    - `oidc_provider_arn` (String) **Required**\
        oidc provider arn
    - `region` (String) **Required**\
        region
    - `security_group_ids` (Set of String) **Required**\
        security group ids
    - `storage_role_arn` (String) **Required**\
        storage role arn
    - `vpc_id` (String) **Required**\
        vpc id
    - `vswitch_ids` (Set of String) **Required**\
        vswitch ids
    - `zones` (Set of String) **Required**\
        zones
- `aws` (Attributes)\
    AWS configuration for the BYOC project
    - `cse` (Attributes)\
        CSE (Client-Side Encryption) configuration for AWS KMS encryption
        - `aws_cse_role_arn` (String)\
            AWS IAM role ARN for client-side encryption operations
        - `default_aws_cse_key_arn` (String)\
            Default AWS KMS key ARN for client-side encryption
        - `external_id` (String)\
            External ID for cross-account KMS key access
    - `network` (Attributes) **Required**\
        Network configuration
        - `security_group_ids` (Set of String) **Required**\
            List of security group IDs
        - `subnet_ids` (Set of String) **Required**\
            List of subnet IDs
        - `vpc_endpoint_id` (String)\
            VPC endpoint ID
        - `vpc_id` (String) **Required**\
            VPC ID
    - `region` (String) **Required**\
        AWS region
    - `role_arn` (Attributes) **Required**\
        Role ARN configuration
        - `cross_account` (String) **Required**\
            Cross account role ARN
        - `eks` (String) **Required**\
            EKS role ARN
        - `storage` (String) **Required**\
            Storage role ARN
    - `storage` (Attributes) **Required**\
        Storage configuration
        - `bucket_id` (String) **Required**\
            Storage bucket ID
- `azure` (Attributes)\
    Azure configuration for the BYOC project
    - `cse` (Attributes)\
        Optional Milvus client-side encryption using an existing Azure AES Key Vault key and a dedicated user-assigned managed identity. The identity must be authorized for the key and trusted by the DataPlane workload.
        - `default_key_identifier` (String) **Required**\
            Existing Azure AES Key Vault key URL without a version, for example https://customer-kms.vault.azure.net/keys/cmek-key. Requires encrypt, decrypt and get permissions; RSA and Managed HSM are not supported.
        - `identity` (Attributes) **Required**\
            Dedicated user-assigned managed identity for CMEK; separate from storage identities.
            - `client_id` (String) **Required**\
                CMEK identity application (client) ID.
            - `principal_id` (String) **Required**\
                CMEK identity principal (object) ID.
            - `resource_id` (String) **Required**\
                CMEK user-assigned managed identity Azure resource ID.
        - `tenant_id` (String) **Required**\
            Microsoft Entra tenant ID of the dedicated CMEK identity.
    - `identity` (Attributes) **Required**\
        Identity configuration
        - `kubelet` (Attributes) **Required**\
            Kubelet identity configuration
            - `client_id` (String) **Required**\
                Client ID
            - `principal_id` (String) **Required**\
                Principal ID
            - `resource_id` (String) **Required**\
                Resource ID
        - `maintenance` (Attributes) **Required**\
            Maintenance identity configuration
            - `client_id` (String) **Required**\
                Client ID
            - `principal_id` (String) **Required**\
                Principal ID
            - `resource_id` (String) **Required**\
                Resource ID
        - `storages` (Attributes Set) **Required**\
            Storage identity configuration (exactly 10 items required)
            - `client_id` (String) **Required**\
                Client ID of the managed identity
            - `principal_id` (String) **Required**\
                Principal ID of the managed identity
            - `resource_id` (String) **Required**\
                Resource ID of the managed identity
    - `network` (Attributes) **Required**\
        Network configuration
        - `nsg_ids` (Set of String) **Required**\
            List of network security group IDs
        - `private_endpoint_id` (String)\
            Private endpoint ID
        - `subnet_ids` (Set of String) **Required**\
            List of subnet IDs
        - `vnet_id` (String) **Required**\
            virtual network ID
    - `region` (String) **Required**\
        Azure region
    - `storage` (Attributes) **Required**\
        Storage configuration
        - `container_name` (String) **Required**\
            Storage container name
        - `storage_account_name` (String) **Required**\
            Storage account name
- `data_plane_id` (String) **Required**\
    The ID of the data plane
- `ext_config` (String)\
    External configuration
- `gcp` (Attributes)\
    GCP configuration for the BYOC project
    - `cse` (Attributes)\
        Optional Milvus CMEK configuration. Uses a dedicated GCP service account; the DataPlane workload identity must be allowed to impersonate it.
        - `default_key_name` (String) **Required**\
            Regional CryptoKey resource name to verify and register during bootstrap. Individual clusters must still opt into CMEK.
        - `service_account_email` (String) **Required**\
            Dedicated GCP CSE service account email in the BYOC project.
    - `gke` (Attributes) **Required**\
        GKE cluster configuration
        - `cluster_name` (String) **Required**\
            GKE cluster name
        - `zones` (Set of String) **Required**\
            GKE node locations
    - `identity` (Attributes) **Required**\
        GCP service account configuration
        - `gke_node_sa` (String) **Required**\
            GKE node service account email
        - `management_sa` (String) **Required**\
            Maintenance service account email
        - `storage_sa` (String) **Required**\
            Storage service account email
    - `network` (Attributes) **Required**\
        GCP network configuration
        - `lb_subnet_name` (String) **Required**\
            Regional managed proxy load balancer subnet name
        - `pod_subnet_name` (String) **Required**\
            Pod secondary range name
        - `primary_subnet_name` (String) **Required**\
            Primary subnet name
        - `psc_endpoint_ip` (String)\
            Private Service Connect endpoint IP
        - `service_subnet_name` (String) **Required**\
            Service secondary range name
        - `vpc_name` (String) **Required**\
            VPC network name
    - `project_id` (String) **Required**\
        Customer GCP project ID
    - `region` (String) **Required**\
        GCP region
    - `storage` (Attributes) **Required**\
        GCP storage configuration
        - `bucket_id` (String) **Required**\
            GCS bucket ID
- `id` (String) **Read-only**\
    Project identifier
- `project_id` (String) **Required**\
    The ID of the project
- `status` (Number) **Read-only**\
    The status of the BYOC project
- `timeouts` (Block)
    - `create` (String)\
        A string that can be [parsed as a duration](https://pkg.go.dev/time#ParseDuration) consisting of numbers and unit suffixes, such as "30s" or "2h45m". Valid time units are "s" (seconds), "m" (minutes), "h" (hours).
    - `delete` (String)\
        A string that can be [parsed as a duration](https://pkg.go.dev/time#ParseDuration) consisting of numbers and unit suffixes, such as "30s" or "2h45m". Valid time units are "s" (seconds), "m" (minutes), "h" (hours). Setting a timeout for a Delete operation is only applicable if changes are saved into state before the destroy operation occurs.
    - `update` (String)\
        A string that can be [parsed as a duration](https://pkg.go.dev/time#ParseDuration) consisting of numbers and unit suffixes, such as "30s" or "2h45m". Valid time units are "s" (seconds), "m" (minutes), "h" (hours).